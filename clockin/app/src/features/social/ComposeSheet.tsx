import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { api, errorMessage } from '@/api';
import { Button, Chip, ChipRow, Icon } from '@/components/buttons';
import { confirm, EmptyState, toast } from '@/components/feedback';
import { ErrorNote, Field, FieldLabel, PickerSheet } from '@/components/fields';
import { Panel } from '@/components/Panel';
import { useCropper } from '@/components/photos/CropSheet';
import { Photo } from '@/components/photos/Photo';
import { Sheet } from '@/components/Sheet';
import { Tap } from '@/components/Tap';
import { Text } from '@/components/Text';
import { categoryIcon } from '@/lib/categories';
import { addDays, dateKey, formatDay, parseDateKey } from '@/lib/dates';
import { entryDate } from '@/lib/tasks';
import type { Audience, Post, Task } from '@/lib/types';
import { useCategories, usePatchTask, useTasks } from '@/state/data';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { AudiencePicker } from './audience';
import { ExtrasPanel, extrasOf } from './extras';
import { stopSong } from './player';

const MAX_TASKS = 10;
/** Days offered as chips. Older ones are in the calendar. */
const RECENT_DAYS = 7;

const dayOf = (task: Task) => dateKey(entryDate(task) ?? new Date());
const dayName = (key: string) => {
  const now = new Date();
  if (key === dateKey(now)) return 'Today';
  if (key === dateKey(addDays(now, -1))) return 'Yesterday';
  return formatDay(parseDateKey(key) ?? now);
};

/** Makes one post from several tasks finished on the same day, or edits one. */
export function ComposeSheet({ visible, post, onClose }: { visible: boolean; post?: Post; onClose: () => void }) {
  return visible ? <Compose post={post} onClose={onClose} /> : null;
}

function Compose({ post, onClose }: { post?: Post; onClose: () => void }) {
  useEffect(() => stopSong(), []); // a post behind the sheet may be playing
  const queries = useQueryClient();
  const { data } = useTasks();
  const [picked, setPicked] = useState<string[]>(() => post?.tasks?.map((t) => t.taskId) ?? []);
  const [caption, setCaption] = useState(post?.description ?? '');
  const [audience, setAudience] = useState<Audience>(post?.audience ?? 'everyone');
  const [extras, setExtras] = useState(() => extrasOf(post));
  const [chosenDay, setChosenDay] = useState<string | null>(null);
  const [calendar, setCalendar] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cropper, crop] = useCropper();
  const [cropping, setCropping] = useState(false);
  const patchTask = usePatchTask();

  const finished = useMemo(
    () =>
      (data ?? [])
        .filter((t) => t.status === 'completed')
        .sort((a, b) => (entryDate(b)?.getTime() ?? 0) - (entryDate(a)?.getTime() ?? 0)),
    [data]
  );
  const days = useMemo(() => [...new Set(finished.map(dayOf))], [finished]);
  const firstPicked = finished.find((t) => t._id === picked[0]);
  const day = chosenDay ?? (firstPicked ? dayOf(firstPicked) : days[0]) ?? dateKey(new Date());
  const recent = days.slice(0, RECENT_DAYS);
  const chips = recent.includes(day) ? recent : [...recent, day];
  // Older posts may mix days, so what's picked always shows
  const shown = finished.filter((t) => dayOf(t) === day || picked.includes(t._id));
  const chosen = picked.flatMap((id) => finished.find((t) => t._id === id) ?? []);
  const photos = chosen.reduce((n, t) => n + (t.images?.length ?? 0), 0);

  const toggle = (id: string) => {
    setError(null);
    if (picked.includes(id)) return setPicked(picked.filter((p) => p !== id));
    if (picked.length >= MAX_TASKS) return toast(`A post can have up to ${MAX_TASKS} tasks.`);
    setPicked([...picked, id]);
  };

  const cropPhoto = async (task: Task, i: number) => {
    const images = task.images ?? [];
    const cropped = await crop([images[i]]);
    if (!cropped || cropped[0] === images[i]) return;
    setCropping(true);
    try {
      const [url] = await api.uploadImages([{ uri: cropped[0] }]);
      patchTask(task._id, await api.updateTask(task._id, { images: images.map((uri, j) => (j === i ? url : uri)) }));
      queries.invalidateQueries({ queryKey: ['posts'] });
    } catch (e) {
      toast(`Couldn't save the cropped photo. ${errorMessage(e)}`);
    } finally {
      setCropping(false);
    }
  };

  const changeDay = async (next: string) => {
    if (next === day) return;
    if (picked.length) {
      const ok = await confirm({
        title: `Switch to ${dayName(next)}?`,
        message: 'A post can only have tasks from one day, so the ones you picked will be unselected.',
        confirmLabel: 'Switch',
      });
      if (!ok) return;
      setPicked([]);
    }
    setError(null);
    setChosenDay(next);
  };

  const close = async () => {
    if (busy) return;
    const before = post?.tasks?.map((t) => t.taskId) ?? [];
    const dirty =
      picked.join() !== before.join() || caption !== (post?.description ?? '') || audience !== (post?.audience ?? 'everyone') ||
      JSON.stringify(extras) !== JSON.stringify(extrasOf(post));
    if (dirty && !(await confirm({ title: post ? 'Discard changes?' : 'Discard this post?', message: "It hasn't been saved.", confirmLabel: 'Discard', destructive: true }))) return;
    stopSong();
    onClose();
  };

  const save = async () => {
    if (busy) return;
    if (!picked.length) return setError('Pick at least one task.');
    setBusy(true);
    setError(null);
    try {
      const body = { caption: caption.trim(), audience, ...extras };
      const tasks = { taskIds: picked, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone };
      const sameTasks = picked.join() === post?.tasks?.map((t) => t.taskId).join();
      if (post) await api.updatePost(post._id, sameTasks ? body : { ...body, ...tasks });
      else await api.createPost({ ...body, ...tasks });
      queries.invalidateQueries({ queryKey: ['posts'] });
      queries.invalidateQueries({ queryKey: ['people', 'one'] });
      toast(post ? 'Post updated' : 'Posted');
      stopSong();
      onClose();
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  };

  const count = `${picked.length} ${picked.length === 1 ? 'task' : 'tasks'} · ${photos} ${photos === 1 ? 'photo' : 'photos'}`;
  return (
    <Sheet
      visible
      onClose={close}
      title={post ? 'Edit post' : 'New post'}
      footer={<Button label={post ? 'Save changes' : 'Post'} icon={post ? 'check' : 'send'} loading={busy} disabled={!picked.length || cropping} onPress={save} />}
    >
      <ErrorNote message={error} />
      <Panel style={{ gap: space.lg }}>
        <Field label="Caption" placeholder="How was it?" multiline maxLength={1000} value={caption} onChangeText={setCaption} autoCapitalize="sentences" />
        <View>
          <FieldLabel>Who can see it</FieldLabel>
          <AudiencePicker value={audience} choices={['everyone', 'friends']} onChange={setAudience} />
        </View>
      </Panel>
      <ExtrasPanel value={extras} onChange={setExtras} />
      {photos > 0 && (
        <Panel style={{ gap: space.md }}>
          <View>
            <Text variant="title" accessibilityRole="header">Photos</Text>
            <Text variant="small" muted>{cropping ? 'Saving the cropped photo…' : 'Tap one to crop it. It changes in your Journal too.'}</Text>
          </View>
          <ChipRow>
            {chosen.flatMap((t) =>
              (t.images ?? []).map((uri, i) => (
                <Tap key={`${t._id}-${i}`} haptic disabled={busy || cropping} accessibilityLabel={`Crop photo ${i + 1} of ${t.taskTitle}`} onPress={() => void cropPhoto(t, i)}>
                  <Photo uri={uri} style={{ width: 92, height: 92, borderRadius: radius.md }} />
                  <View pointerEvents="none" style={{ position: 'absolute', right: 6, bottom: 6, width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: '#000000A6' }}>
                    <Icon name="crop" size={15} color="#FFFFFF" />
                  </View>
                </Tap>
              ))
            )}
          </ChipRow>
        </Panel>
      )}
      <Panel style={{ gap: space.md }}>
        <View>
          <Text variant="title" accessibilityRole="header">Tasks</Text>
          <Text variant="small" muted>{picked.length ? count : `Pick up to ${MAX_TASKS} from the same day. Their photos, notes and categories come along.`}</Text>
        </View>
        {finished.length > 0 && (
          <ChipRow>
            {chips.map((d) => <Chip key={d} label={dayName(d)} selected={d === day} onPress={() => void changeDay(d)} />)}
            {days.length > RECENT_DAYS && <Chip label="Another day" icon="event" onPress={() => setCalendar(true)} />}
          </ChipRow>
        )}
        {shown.map((t) => (
          <TaskOption key={t._id} task={t} order={picked.indexOf(t._id) + 1} onPress={() => toggle(t._id)} />
        ))}
        {!shown.length && (
          <EmptyState
            icon="auto-stories"
            title={finished.length ? 'Nothing finished that day' : 'No finished tasks yet'}
            message={finished.length ? undefined : 'Complete a task on the Clock, then you can post it.'}
          />
        )}
        {cropper}
        <PickerSheet
          open={calendar}
          title="Choose a day"
          mode="date"
          value={parseDateKey(day) ?? new Date()}
          max={new Date()}
          onClose={() => setCalendar(false)}
          onPick={(d) => setTimeout(() => void changeDay(dateKey(d)), 400)}
        />
      </Panel>
    </Sheet>
  );
}

function TaskOption({ task, order, onPress }: { task: Task; order: number; onPress: () => void }) {
  const { c, tint, onTint } = useTheme();
  const { byKey } = useCategories();
  const category = byKey(task.category);
  const date = entryDate(task);
  const images = task.images ?? [];
  const on = order > 0;
  const photos = images.length > 0 && `${images.length} ${images.length === 1 ? 'photo' : 'photos'}`;
  const about = [category.name, date && formatDay(date), photos].filter(Boolean).join(' · ');
  return (
    <Tap
      haptic
      scaleTo={0.98}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: on }}
      accessibilityLabel={`${task.taskTitle}, ${about}`}
      onPress={onPress}
      style={{
        flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.sm, borderRadius: radius.md, borderCurve: 'continuous',
        backgroundColor: c.circle, borderWidth: 2, borderColor: on ? c.accent : 'transparent',
      }}
    >
      {images.length ? (
        <Photo uri={images[0]} style={{ width: 52, height: 52, borderRadius: radius.sm }} />
      ) : (
        <View style={{ width: 52, height: 52, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', backgroundColor: tint(category.color) }}>
          <Icon name={categoryIcon(category.icon)} color={onTint(category.color)} />
        </View>
      )}
      <View style={{ flex: 1 }}>
        <Text variant="subtitle" numberOfLines={1}>{task.taskTitle}</Text>
        <Text variant="small" muted numberOfLines={1}>{about}</Text>
      </View>
      <View
        style={{
          width: 30, height: 30, borderRadius: 15, marginRight: 4, alignItems: 'center', justifyContent: 'center',
          backgroundColor: on ? c.accent : 'transparent', borderWidth: on ? 0 : 2, borderColor: c.outline,
        }}
      >
        {on && <Text variant="label" color={c.onAccent}>{order}</Text>}
      </View>
    </Tap>
  );
}
