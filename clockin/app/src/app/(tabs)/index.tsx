import { useQueryClient } from '@tanstack/react-query';
import { useIsFocused, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { api, errorMessage } from '@/api';
import { CircleButton, Icon } from '@/components/buttons';
import { Creature } from '@/components/Creature';
import { EmptyState, Skeleton, confirm, toast } from '@/components/feedback';
import { Row } from '@/components/fields';
import { Panel } from '@/components/Panel';
import { HeaderPanel, Screen } from '@/components/Screen';
import { Tap } from '@/components/Tap';
import { Text } from '@/components/Text';
import { CharacterFace } from '@/features/character/CharacterFace';
import { Dial } from '@/features/clock/Dial';
import { NowCard } from '@/features/clock/NowCard';
import { OverdueSheet } from '@/features/clock/OverdueSheet';
import { ScopeSheet } from '@/features/clock/ScopeSheet';
import { useSkin } from '@/features/clock/skins';
import { TaskCard } from '@/features/clock/TaskCard';
import { TaskSheet } from '@/features/clock/TaskSheet';
import { useFinishTask } from '@/features/clock/useFinishTask';
import { useHiddenTasks } from '@/features/clock/useHiddenTasks';
import { useOverdue } from '@/features/clock/useOverdue';
import { StepsLine } from '@/features/health/StepsLine';
import { JournalEntrySheet } from '@/features/journal/JournalEntrySheet';
import { BellButton } from '@/features/notifications/BellButton';
import { cardFromDay, type CardInfo } from '@/features/share/cards';
import { CardSheet, PictureButton } from '@/features/share/CardSheet';
import { formatClock, formatDay, greeting, isSameDay } from '@/lib/dates';
import { isActiveAt, isOnClock, missedTasks, sortForClock, type ClockTask } from '@/lib/tasks';
import type { Task } from '@/lib/types';
import { setShowCharacter, useClockStyle, useShowCharacter } from '@/state/clockStyle';
import { useCategories, useClockTasks, useNow, usePatchTask, useRefreshTasks, useSeries } from '@/state/data';
import { useUse24h, useUser } from '@/state/session';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

export default function ClockScreen() {
  const { c } = useTheme();
  const router = useRouter();
  const user = useUser();
  const now = useNow();
  const { width } = useWindowDimensions();
  const style = useClockStyle();
  const showCharacter = useShowCharacter();
  const queries = useQueryClient();
  const refresh = useRefreshTasks();
  const patchTask = usePatchTask();
  const finishTask = useFinishTask();
  const { clockTasks, isPending, isError, error } = useClockTasks();
  const series = useSeries();
  const { hidden, hide, unhide } = useHiddenTasks(user._id);

  const [refreshing, setRefreshing] = useState(false);
  const [editor, setEditor] = useState<{ key: number; open: boolean; task: ClockTask | null }>({ key: 0, open: false, task: null });
  const [deleting, setDeleting] = useState<ClockTask | null>(null);
  const [dayCard, setDayCard] = useState<CardInfo | null>(null);
  const [journalTask, setJournalTask] = useState<{ task: Task; editing: boolean } | null>(null);

  // Earlier days' tasks leave the clock at midnight.
  const onClock = useMemo(() => clockTasks.filter((t) => isOnClock(t, now)), [clockTasks, now]);
  const visible = useMemo(() => sortForClock(onClock.filter((t) => !hidden.has(t.id))), [onClock, hidden]);
  const missed = useMemo(() => missedTasks(clockTasks, now), [clockTasks, now]);
  const hiddenToday = onClock.filter((t) => hidden.has(t.id));
  const current = visible.find((t) => isActiveAt(t, now)) ?? null;
  const next =
    visible.filter((t) => !t.done && t.start > now).sort((a, b) => a.start.getTime() - b.start.getTime())[0] ?? null;
  // Only asks while the Clock itself is in view: iOS can't open a sheet over another one
  const focused = useIsFocused();
  const skin = useSkin({ tasks: showCharacter ? onClock : visible, current: showCharacter ? (onClock.find((t) => isActiveAt(t, now)) ?? null) : current, now, style: showCharacter ? undefined : style });
  const use24h = useUse24h();
  const { overdue, markAsked } = useOverdue(user._id, clockTasks, now);
  const [addingPhotos, setAddingPhotos] = useState(false);
  const asking = focused && overdue.length > 0 && !editor.open && !deleting && !journalTask && !addingPhotos && !dayCard;
  const loadFailed = isError && !clockTasks.length;

  const openEditor = async (task: ClockTask | null) => {
    // The repeat rules are needed to check for clashes and to edit a repeating task.
    if (!series.data && !(await series.refetch()).data) {
      toast("Couldn't load your repeating tasks. Check your connection and try again.");
      return;
    }
    setEditor((e) => ({ key: e.key + 1, open: true, task }));
  };

  const pullToRefresh = async () => {
    setRefreshing(true);
    await refresh().catch(() => {});
    setRefreshing(false);
  };

  const toggle = async (task: ClockTask) => {
    if (!task.done && task.start > new Date()) {
      const starts = `${isSameDay(task.start, new Date()) ? '' : `${formatDay(task.start)}, `}${formatClock(task.start, use24h)}`;
      const early = await confirm({
        title: 'Already done?',
        message: `"${task.title}" doesn't start until ${starts}. Mark it as done now?`,
        confirmLabel: 'Mark done',
      });
      if (!early) return;
    }
    return finish(task);
  };

  /** With `at`, the answer to an overdue check-in: another sheet is open, so no journal shortcut. */
  const finish = async (task: ClockTask, at?: Date) => {
    const updated = await finishTask(task, at);
    if (updated && !task.done) {
      toast(`Nice! "${task.title}" is done.`, at ? undefined : { label: 'Add to journal', onPress: () => setJournalTask({ task: updated, editing: true }) });
    }
  };

  const remove = async (task: ClockTask, andFuture: boolean) => {
    const before = queries.getQueriesData<Task[]>({ queryKey: ['tasks'] });
    patchTask(task.id, null);
    try {
      if (andFuture && task.raw.series) await api.deleteSeries(task.raw.series, task.id);
      else await api.deleteTask(task.id);
      refresh().catch(() => {});
    } catch (e) {
      before.forEach(([key, data]) => queries.setQueryData(key, data));
      toast(`Couldn't delete the task. ${errorMessage(e)}`);
    }
  };

  const askDelete = async (task: ClockTask) => {
    if (task.raw.series) return setDeleting(task);
    const ok = await confirm({
      title: 'Delete task?',
      message: 'This action cannot be undone.',
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (ok) remove(task, false);
  };

  const hideTask = (task: ClockTask) => {
    hide(task.id);
    toast('Task hidden', { label: 'Undo', onPress: () => unhide([task.id]) });
  };

  const dialSize = Math.min(width - space.xs * 2 - space.md * 2, 420);

  return (
    <>
      <Screen
        onRefresh={pullToRefresh}
        refreshing={refreshing}
        header={
          <HeaderPanel
            title={user.firstName || user.username}
            subtitle={`${greeting(now)} · ${formatDay(now)}`}
            left={
              <CircleButton
                icon="schedule"
                label={showCharacter ? 'Show the clock' : 'Show your character'}
                onPress={() => setShowCharacter(!showCharacter)}
              >
                {showCharacter ? undefined : <Creature width={29} color={c.text} handColor={c.circle} />}
              </CircleButton>
            }
            right={<BellButton />}
          />
        }
      >
        <Panel padded={false} style={{ alignItems: 'center', padding: space.md, paddingBottom: space.lg, gap: space.md }}>
          {showCharacter ? (
            <CharacterFace size={dialSize} tasks={onClock} now={now} />
          ) : (
            <Dial size={dialSize} style={style} tasks={visible} current={current} next={next} now={now} onTaskPress={openEditor} />
          )}
          <StepsLine />
          <Progress tasks={visible} />
          <Legend tasks={visible} />
        </Panel>

        <NowCard skin={skin} current={current} next={next} now={now} onDone={toggle} onPhotos={setAddingPhotos} />

        <Tap
          haptic
          accessibilityLabel="Add a task"
          onPress={() => openEditor(null)}
          style={{ height: 68, borderRadius: radius.full, backgroundColor: c.sandSoft, alignItems: 'center', justifyContent: 'center' }}
        >
          <View style={{ width: 50, height: 50, borderRadius: 25, backgroundColor: c.sand, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="add" size={28} color={c.onSand} />
          </View>
        </Tap>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.lg, paddingTop: space.md, paddingBottom: 4 }}>
          <Text variant="title" accessibilityRole="header">Today</Text>
          {visible.length > 0 && (
            <View style={{ minWidth: 26, height: 26, borderRadius: 13, paddingHorizontal: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: c.panel }}>
              <Text variant="label">{visible.length}</Text>
            </View>
          )}
          {hiddenToday.length > 0 && (
            <Tap
              hitSlop={12}
              accessibilityLabel={`Show ${hiddenToday.length} hidden`}
              onPress={() => unhide(hiddenToday.map((t) => t.id))}
              style={{ marginLeft: 'auto' }}
            >
              <Text variant="label" muted>Show {hiddenToday.length} hidden</Text>
            </Tap>
          )}
          {visible.length > 0 && (
            <View style={{ marginLeft: hiddenToday.length ? undefined : 'auto' }}>
              <PictureButton size={40} label="Share your day" onPress={() => setDayCard(cardFromDay(visible, now))} />
            </View>
          )}
        </View>

        {isPending ? (
          [0, 1, 2].map((i) => <Skeleton key={i} height={88} />)
        ) : loadFailed ? (
          <EmptyState icon="cloud-off" title="Couldn't load your tasks" message={errorMessage(error)} actionLabel="Try again" onAction={pullToRefresh} />
        ) : visible.length === 0 ? (
          <EmptyState
            icon="schedule"
            title="Your day is wide open"
            message="Add tasks to see them on your clock."
            actionLabel="Add a task"
            onAction={() => openEditor(null)}
          />
        ) : (
          visible.map((t) => (
            <TaskCard
              key={t.id}
              task={t}
              current={t.id === current?.id}
              onToggle={() => toggle(t)}
              onEdit={() => openEditor(t)}
              // An empty entry opens ready to fill in
              onJournal={() => setJournalTask({ task: t.raw, editing: !t.raw.images?.length && !t.raw.description })}
              onDelete={() => askDelete(t)}
              onHide={() => hideTask(t)}
            />
          ))
        )}

        {missed.length > 0 && (
          <Panel style={{ marginTop: space.md, paddingVertical: space.md, paddingHorizontal: space.lg }}>
            <Row
              icon="history"
              title="From earlier days"
              hint={missed.length === 1 ? '1 unfinished task' : `${missed.length} unfinished tasks`}
              onPress={() => router.push('/missed')}
            />
          </Panel>
        )}
      </Screen>

      {editor.key > 0 && (
        <TaskSheet
          key={editor.key}
          visible={editor.open}
          existing={editor.task}
          tasks={onClock}
          hidden={hidden}
          series={series.data ?? []}
          onClose={() => setEditor((e) => ({ ...e, open: false }))}
        />
      )}
      <ScopeSheet
        visible={!!deleting}
        title="Delete repeating task?"
        danger
        onClose={() => setDeleting(null)}
        onChoose={(andFuture) => {
          setDeleting(null);
          if (deleting) remove(deleting, andFuture);
        }}
      />
      <OverdueSheet
        visible={asking}
        tasks={overdue}
        now={now}
        // It belongs to the day it was planned for, even when you answer the next morning
        onDone={(t) => void finish(t, t.end)}
        onSkip={(t) => markAsked([t])}
        onClose={() => markAsked(overdue)}
        onAllowed={() => void refresh()}
      />
      <CardSheet card={dayCard} onClose={() => setDayCard(null)} />
      <JournalEntrySheet task={journalTask?.task ?? null} startEditing={journalTask?.editing} onClose={() => setJournalTask(null)} />
    </>
  );
}

function Progress({ tasks }: { tasks: ClockTask[] }) {
  const { c } = useTheme();
  const done = tasks.filter((t) => t.done).length;
  const percent = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
  if (!tasks.length) return null;
  return (
    <View style={{ alignSelf: 'stretch', paddingHorizontal: space.md, gap: space.sm }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text variant="label">{done} of {tasks.length} done today</Text>
        <Text variant="label" muted>{percent}%</Text>
      </View>
      <View style={{ height: 10, borderRadius: 5, backgroundColor: c.circle, overflow: 'hidden' }}>
        <View style={{ height: '100%', width: `${percent}%`, borderRadius: 5, backgroundColor: c.sage }} />
      </View>
    </View>
  );
}

/** Only the categories used on today's clock. */
function Legend({ tasks }: { tasks: ClockTask[] }) {
  const { tint } = useTheme();
  const { byKey } = useCategories();
  const keys = [...new Set(tasks.map((t) => t.category))];
  if (!keys.length) return null;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: space.lg, rowGap: 6 }}>
      {keys.map((key) => (
        <View key={key} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: tint(byKey(key).color) }} />
          <Text variant="small" muted>{byKey(key).name}</Text>
        </View>
      ))}
    </View>
  );
}
