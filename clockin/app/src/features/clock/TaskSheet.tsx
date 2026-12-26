import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { View } from 'react-native';
import { api, errorMessage } from '@/api';
import { Button, Chip, Icon } from '@/components/buttons';
import { CategoryPicker } from '@/components/CategoryPicker';
import { toast } from '@/components/feedback';
import { ErrorNote, Field, FieldLabel, TimeField, Toggle } from '@/components/fields';
import { Panel } from '@/components/Panel';
import { Sheet } from '@/components/Sheet';
import { Text } from '@/components/Text';
import { dateKey, formatDuration, isSameDay, isoWeekday, toHHmm } from '@/lib/dates';
import { requestReminderPermission } from '@/lib/notifications';
import { hasEnded, repeatLabel, sameRule, seriesOverlaps } from '@/lib/series';
import { ALARM_OPTIONS, findOverlap, rangeOn, type ClockTask } from '@/lib/tasks';
import type { RepeatRule, Series, TaskInput } from '@/lib/types';
import { useCategories, useRefreshTasks } from '@/state/data';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';
import { RepeatField } from './RepeatField';
import { ScopeSheet } from './ScopeSheet';

type Props = {
  visible: boolean;
  /** Null adds a new task to today. */
  existing: ClockTask | null;
  /** Moves `existing`, from an earlier day, to today */
  toToday?: boolean;
  /** Today's tasks, for the overlap check */
  tasks: ClockTask[];
  hidden: Set<string>;
  series: Series[];
  onClose: () => void;
};

const nextQuarter = () => {
  const now = new Date();
  return ((Math.floor((now.getHours() * 60 + now.getMinutes()) / 15) + 1) * 15) % 1440;
};

/** The task's own time if that's still ahead and free today, or else the next free quarter hour. */
const startToday = ({ startMinute, duration }: ClockTask, tasks: ClockTask[], hidden: Set<string>) => {
  const now = new Date();
  const first = nextQuarter();
  const later = Array.from({ length: Math.ceil((1440 - first) / 15) }, (_, i) => first + i * 15);
  const free = [startMinute, ...later].find((minute) => {
    const { start, end } = rangeOn(now, minute, minute + duration);
    return start > now && !findOverlap(start, end, tasks, hidden);
  });
  return free ?? first;
};

/** Add or edit a task. Give it a new `key` each time it opens, so the form starts fresh. */
export function TaskSheet({ visible, existing, toToday = false, tasks, hidden, series, onClose }: Props) {
  const { c } = useTheme();
  const { categories } = useCategories();
  const refresh = useRefreshTasks();

  const [before] = useState<RepeatRule | null>(() => {
    const rule = toToday ? undefined : series.find((s) => s._id === existing?.raw.series);
    return rule ? { days: rule.days, endDate: rule.endDate ?? null } : null;
  });
  const [title, setTitle] = useState(existing?.title ?? '');
  const [category, setCategory] = useState(existing?.category ?? categories[0].key);
  const [start, setStart] = useState(() =>
    !existing ? nextQuarter() : toToday ? startToday(existing, tasks, hidden) : existing.startMinute
  );
  const [end, setEnd] = useState(() => (start + (existing?.duration ?? 60)) % 1440);
  const [notes, setNotes] = useState(existing?.raw.description ?? '');
  const [repeat, setRepeat] = useState(before);
  const [alarm, setAlarm] = useState(existing?.raw.alarm?.enabled ?? false);
  const [alarmMinutes, setAlarmMinutes] = useState(() => {
    const saved = existing?.raw.alarm?.minutesBefore ?? 10;
    return ALARM_OPTIONS.includes(saved) ? saved : 10;
  });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [asking, setAsking] = useState(false);

  // Editing keeps the task on its own day.
  const day = existing && !toToday ? existing.start : new Date();
  const range = rangeOn(day, start, end);

  /** Wraps a setter so changing anything clears the last error. */
  const edit = <T,>(set: (value: T) => void) => (value: T) => {
    set(value);
    setError(null);
  };

  const moveStart = edit((value: number) => {
    setStart(value);
    setEnd((value + range.duration) % 1440); // keep the task's length
  });

  const validate = (): string | null => {
    if (!title.trim()) return 'Please enter a title.';
    if (repeat) {
      if (!repeat.days.length) return 'Pick at least one day to repeat on.';
      const clash = series.find(
        (s) =>
          s._id !== existing?.raw.series &&
          !hasEnded(s, new Date()) &&
          seriesOverlaps(s, repeat.days, start, range.duration)
      );
      if (clash) return `This overlaps with your repeating task "${clash.taskTitle}" (${repeatLabel(clash.days)}).`;
    }
    if (existing && !toToday) return null;
    // A repeat that skips today can't clash with today's tasks.
    if (repeat && !repeat.days.includes(isoWeekday(day))) return null;
    return findOverlap(range.start, range.end, tasks, hidden);
  };

  const save = async (andFuture: boolean) => {
    setSaving(true);
    setError(null);
    const input: TaskInput = {
      taskTitle: title.trim(),
      category,
      timeRange: `${toHHmm(start)}-${toHHmm(end)}`,
      description: notes.trim(),
      alarm: { enabled: alarm, minutesBefore: alarmMinutes },
    };
    let message: string | null = null;
    try {
      const date = dateKey(day);
      const seriesId = existing?.raw.series;
      if (existing && toToday) {
        await api.updateTask(existing.id, { ...input, date });
        message = `"${input.taskTitle}" is on today's clock.`;
      } else if (!existing) {
        if (repeat) {
          const { task } = await api.createSeries({ ...input, ...repeat, startDate: date });
          if (!task) message = `Saved · repeats ${repeatLabel(repeat.days)}`;
        } else {
          await api.createTask({ ...input, date });
        }
      } else if (!seriesId && repeat) {
        // A normal task starts repeating.
        await api.createSeries({ ...input, ...repeat, startDate: date, taskId: existing.id });
      } else if (seriesId && andFuture && repeat) {
        await api.updateSeries(seriesId, { ...input, ...repeat, taskId: existing.id });
      } else {
        await api.updateTask(existing.id, input);
        // Repeat was switched off: keep this task, stop the rest.
        if (seriesId && andFuture && !repeat) await api.deleteSeries(seriesId);
      }
    } catch (e) {
      setError(errorMessage(e));
      setSaving(false);
      return;
    }

    // Before the refresh, so the reminder can be scheduled with it.
    if (alarm && !existing?.raw.alarm?.enabled && !(await requestReminderPermission())) {
      message = "Turn on notifications for cLock-In in your phone's Settings to get reminders.";
    }
    await refresh().catch(() => {});
    onClose();
    if (message) toast(message);
  };

  const submit = () => {
    const problem = validate();
    if (problem) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
      setError(problem);
      return;
    }
    // Changing the repeat itself always means "from now on"; otherwise ask.
    const repeatChanged = before && repeat ? !sameRule(before, repeat) : before !== repeat;
    if (before && !repeatChanged) setAsking(true);
    else save(repeatChanged);
  };

  return (
    <Sheet
      visible={visible}
      title={toToday ? 'Do it today' : existing ? 'Edit task' : 'New task'}
      onClose={() => !saving && onClose()}
      footer={
        <View style={{ gap: space.sm }}>
          <ErrorNote message={error} />
          <Button label={toToday ? 'Move to today' : existing ? 'Save changes' : 'Add task'} icon={toToday ? 'today' : existing ? 'check' : 'add'} loading={saving} onPress={submit} />
        </View>
      }
    >
      <Panel style={{ gap: space.lg }}>
        <Field
          label="Title"
          placeholder="What are you clocking?"
          value={title}
          onChangeText={edit(setTitle)}
          autoFocus={!existing}
          autoCapitalize="sentences"
          returnKeyType="done"
        />
        <View>
          <FieldLabel>Category</FieldLabel>
          <CategoryPicker selected={category} onSelect={edit(setCategory)} />
        </View>
      </Panel>

      <Panel>
        <FieldLabel
          right={
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Icon name="timelapse" size={14} color={c.textMuted} />
              <Text variant="label" muted>
                {formatDuration(range.duration)}
                {!isSameDay(range.start, range.end) && ' · ends tomorrow'}
              </Text>
            </View>
          }
        >
          Time
        </FieldLabel>
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <TimeField label="Starts" icon="play-circle-outline" value={start} onChange={moveStart} />
          <TimeField label="Ends" icon="stop-circle" value={end} onChange={edit(setEnd)} />
        </View>
      </Panel>

      <Panel>
        <Field label="Notes" placeholder="Optional" value={notes} onChangeText={edit(setNotes)} multiline autoCapitalize="sentences" />
      </Panel>

      {!toToday && <RepeatField value={repeat} day={day} onChange={edit(setRepeat)} />}

      <Panel style={{ gap: space.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <Icon name="alarm" color={c.textMuted} />
          <View style={{ flex: 1 }}>
            <Text variant="subtitle">Reminder</Text>
            <Text variant="small" muted>Get notified before the task ends</Text>
          </View>
          <Toggle label="Reminder" value={alarm} onChange={edit(setAlarm)} />
        </View>
        {alarm && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {ALARM_OPTIONS.map((m) => (
              <Chip key={m} label={m === 60 ? '1 hour' : `${m} min`} selected={alarmMinutes === m} onPress={() => edit(setAlarmMinutes)(m)} />
            ))}
          </View>
        )}
      </Panel>

      <ScopeSheet
        visible={asking}
        title="Save changes to"
        onClose={() => setAsking(false)}
        onChoose={(andFuture) => {
          setAsking(false);
          save(andFuture);
        }}
      />
    </Sheet>
  );
}
