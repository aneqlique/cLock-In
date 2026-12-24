import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { api, errorMessage } from '@/api';
import { Button, Icon } from '@/components/buttons';
import { confirm, EmptyState, toast } from '@/components/feedback';
import { ErrorNote, Field, FieldLabel } from '@/components/fields';
import { Panel } from '@/components/Panel';
import { Photo } from '@/components/photos/Photo';
import { Sheet } from '@/components/Sheet';
import { Tap } from '@/components/Tap';
import { Text } from '@/components/Text';
import { matchesSearch } from '@/features/journal/search';
import { categoryIcon } from '@/lib/categories';
import { formatDay } from '@/lib/dates';
import { entryDate } from '@/lib/tasks';
import type { Audience, Post, Task } from '@/lib/types';
import { useCategories, useTasks } from '@/state/data';
import { useTheme } from '@/theme/ThemeProvider';
import { palette, radius, space } from '@/theme/tokens';
import { AudiencePicker } from './audience';
import { ExtrasPanel, extrasOf } from './extras';
import { stopSong } from './player';

const MAX_TASKS = 10;
const PAGE = 20;

/** Makes one post from several finished tasks, or edits one. */
export function ComposeSheet({ visible, post, onClose }: { visible: boolean; post?: Post; onClose: () => void }) {
  return visible ? <Compose post={post} onClose={onClose} /> : null;
}

function Compose({ post, onClose }: { post?: Post; onClose: () => void }) {
  useEffect(() => stopSong(), []); // a post behind the sheet may be playing
  const queries = useQueryClient();
  const { data } = useTasks();
  const { byKey } = useCategories();
  const [picked, setPicked] = useState<string[]>(() => post?.tasks?.map((t) => t.taskId) ?? []);
  const [caption, setCaption] = useState(post?.description ?? '');
  const [audience, setAudience] = useState<Audience>(post?.audience ?? 'everyone');
  const [extras, setExtras] = useState(() => extrasOf(post));
  const [search, setSearch] = useState('');
  const [limit, setLimit] = useState(PAGE);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const finished = useMemo(
    () =>
      (data ?? [])
        .filter((t) => t.status === 'completed')
        .sort((a, b) => (entryDate(b)?.getTime() ?? 0) - (entryDate(a)?.getTime() ?? 0)),
    [data]
  );
  const matches = search.trim() ? finished.filter((t) => matchesSearch(t, byKey(t.category), search)) : finished;
  const photos = finished.filter((t) => picked.includes(t._id)).reduce((n, t) => n + (t.images?.length ?? 0), 0);

  const toggle = (id: string) => {
    setError(null);
    if (picked.includes(id)) return setPicked(picked.filter((p) => p !== id));
    if (picked.length >= MAX_TASKS) return toast(`A post can have up to ${MAX_TASKS} tasks.`);
    setPicked([...picked, id]);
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
      const body = { taskIds: picked, caption: caption.trim(), audience, ...extras };
      if (post) await api.updatePost(post._id, body);
      else await api.createPost(body);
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
      footer={<Button label={post ? 'Save changes' : 'Post'} icon={post ? 'check' : 'send'} loading={busy} disabled={!picked.length} onPress={save} />}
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
      <Panel style={{ gap: space.md }}>
        <View>
          <Text variant="title" accessibilityRole="header">Tasks</Text>
          <Text variant="small" muted>{picked.length ? count : `Pick up to ${MAX_TASKS}. Their photos and categories come along.`}</Text>
        </View>
        {finished.length > 6 && (
          <Field icon="search" placeholder="Search finished tasks" value={search} onChangeText={setSearch} autoCorrect={false} returnKeyType="search" />
        )}
        {matches.slice(0, limit).map((t) => (
          <TaskOption key={t._id} task={t} order={picked.indexOf(t._id) + 1} onPress={() => toggle(t._id)} />
        ))}
        {matches.length > limit && <Button label="Show more" variant="secondary" onPress={() => setLimit(limit + PAGE)} />}
        {!matches.length && (
          <EmptyState
            icon={finished.length ? 'search-off' : 'auto-stories'}
            title={finished.length ? 'No matches' : 'No finished tasks yet'}
            message={finished.length ? undefined : 'Complete a task on the Clock, then you can post it.'}
          />
        )}
      </Panel>
    </Sheet>
  );
}

function TaskOption({ task, order, onPress }: { task: Task; order: number; onPress: () => void }) {
  const { c, tint } = useTheme();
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
          <Icon name={categoryIcon(category.icon)} color={palette.ink} />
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
