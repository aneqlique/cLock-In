import { useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { api, errorMessage, type PostExtras } from '@/api';
import { Badge, Button, CircleButton } from '@/components/buttons';
import { CategoryChip } from '@/components/CategoryChip';
import { CategoryPicker } from '@/components/CategoryPicker';
import { confirm, toast } from '@/components/feedback';
import { ErrorNote, Field, FieldLabel, Row, TimeField } from '@/components/fields';
import { Panel } from '@/components/Panel';
import { ImageViewer } from '@/components/photos/ImageViewer';
import { PhotoCarousel } from '@/components/photos/PhotoCarousel';
import { savedPhotos, type GridPhoto } from '@/components/photos/PhotoGrid';
import { Sheet } from '@/components/Sheet';
import { cardFromTask, type CardInfo } from '@/features/share/cards';
import { CardSheet, PictureButton } from '@/features/share/CardSheet';
import { AudiencePicker, AudienceSheet, sharingOf, sharingUpdate, useAudiences, useInGroupPost, type Sharing } from '@/features/social/audience';
import { changedExtras, ExtrasPanel, extrasOf } from '@/features/social/extras';
import { SongPill } from '@/features/social/SongPill';
import { Tap } from '@/components/Tap';
import { Text } from '@/components/Text';
import { formatDay, formatRange, parseRange, toHHmm } from '@/lib/dates';
import { withNames } from '@/lib/people';
import { entryDate } from '@/lib/tasks';
import type { Task } from '@/lib/types';
import { useCategories, usePatchTask, useRefreshTasks, useTasks } from '@/state/data';
import { useUse24h } from '@/state/session';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';
import { PhotoEditor } from './PhotoEditor';

type Props = { task: Task | null; startEditing?: boolean; onClose: () => void };

/** View, edit, share or delete a finished task. Null `task` means closed. */
export function JournalEntrySheet({ task, startEditing = false, onClose }: Props) {
  if (!task) return null;
  return <Entry key={task._id} initial={task} startEditing={startEditing} onClose={onClose} />;
}

type Draft = {
  title: string;
  category: string;
  start: number;
  end: number;
  notes: string;
  photos: GridPhoto[];
  sharing: Sharing;
  extras: PostExtras;
};

const toDraft = (task: Task): Draft => {
  const [start, end] = parseRange(task.timeRange) ?? [540, 600];
  return {
    title: task.taskTitle,
    category: task.category,
    start,
    end,
    notes: task.description ?? '',
    photos: savedPhotos(task.images ?? []),
    sharing: sharingOf(task),
    extras: extrasOf(task),
  };
};

function Entry({ initial, startEditing, onClose }: { initial: Task; startEditing: boolean; onClose: () => void }) {
  const { data } = useTasks();
  const patchTask = usePatchTask();
  const refresh = useRefreshTasks();
  // The cached copy is newer than the one the parent opened us with
  const task = data?.find((t) => t._id === initial._id) ?? initial;

  const audiences = useAudiences();
  const { byKey } = useCategories();
  const use24h = useUse24h();
  const [card, setCard] = useState<CardInfo | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [editing, setEditing] = useState(startEditing);
  const [draft, setDraft] = useState(() => toDraft(task));
  const [original, setOriginal] = useState(draft);
  const [busy, setBusy] = useState<'save' | 'share' | 'delete' | null>(null);
  const [error, setError] = useState<string | null>(null);

  const change = (patch: Partial<Draft>) => {
    setDraft((d) => ({ ...d, ...patch }));
    setError(null);
  };

  const startEdit = () => {
    const fresh = toDraft(task);
    setDraft(fresh);
    setOriginal(fresh);
    setError(null);
    setEditing(true);
  };

  const close = async () => {
    if (busy) return;
    if (!editing) return onClose();
    const dirty = JSON.stringify(draft) !== JSON.stringify(original);
    if (dirty && !(await confirm({ title: 'Discard changes?', message: "Your edits haven't been saved.", confirmLabel: 'Discard', destructive: true }))) return;
    if (startEditing) onClose();
    else setEditing(false);
  };

  const save = async () => {
    if (busy) return;
    if (!draft.title.trim()) return setError('Please enter a title.');
    setBusy('save');
    setError(null);
    try {
      let { photos } = draft;
      const added = photos.filter((p) => p.isNew);
      if (added.length) {
        const urls = await api.uploadImages(added);
        photos = photos.map((p) => (p.isNew ? { id: p.id, uri: urls[added.indexOf(p)] } : p));
        // If the next step fails, trying again won't upload them twice
        change({ photos });
      }
      const timeChanged = draft.start !== original.start || draft.end !== original.end;
      const updated = await api.updateTask(task._id, {
        taskTitle: draft.title.trim(),
        category: draft.category,
        timeRange: timeChanged ? `${toHHmm(draft.start)}-${toHHmm(draft.end)}` : task.timeRange,
        description: draft.notes.trim(),
        images: photos.map((p) => p.uri),
        ...sharingUpdate(draft.sharing),
        ...changedExtras(original.extras, draft.extras),
      });
      patchTask(task._id, updated);
      setEditing(false);
      void refresh();
      toast(updated.setPublic && draft.sharing !== original.sharing ? `Saved and shared with ${audiences[draft.sharing].label.toLowerCase()}` : 'Entry saved');
      if (startEditing) onClose();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  const share = async (next: Sharing) => {
    if (busy) return;
    setBusy('share');
    try {
      patchTask(task._id, await api.updateTask(task._id, sharingUpdate(next)));
      void refresh();
      toast(next === 'me' ? 'Only you can see it now' : `Shared with ${audiences[next].label.toLowerCase()}`);
    } catch (e) {
      toast(`Couldn't update sharing. ${errorMessage(e)}`);
    } finally {
      setBusy(null);
    }
  };

  const remove = async () => {
    if (busy) return;
    const ok = await confirm({ title: 'Delete entry?', message: 'This also removes it from the feed. It cannot be undone.', confirmLabel: 'Delete', destructive: true });
    if (!ok) return;
    setBusy('delete');
    try {
      await api.deleteTask(task._id);
      patchTask(task._id, null);
      void refresh();
      toast('Entry deleted');
      onClose();
    } catch (e) {
      setBusy(null);
      toast(`Couldn't delete the entry. ${errorMessage(e)}`);
    }
  };

  return (
    <Sheet
      visible
      onClose={close}
      title={editing ? 'Edit entry' : 'Journal entry'}
      action={editing ? { label: 'Save', onPress: save, loading: busy === 'save' } : undefined}
      headerRight={
        editing ? undefined : (
          <View style={{ flexDirection: 'row', gap: space.xs }}>
            <CircleButton size={44} icon="edit" label="Edit" disabled={!!busy} onPress={startEdit} />
            <CircleButton size={44} icon="delete-outline" label="Delete" disabled={!!busy} onPress={remove} />
          </View>
        )
      }
      footer={
        editing ? undefined : (
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <PictureButton size={56} label="Make a picture" onPress={() => setCard(cardFromTask(task, byKey, use24h))} />
            <Button
              style={{ flex: 1 }}
              label={task.setPublic ? `Shared with ${audiences[sharingOf(task)].label.toLowerCase()}` : 'Share'}
              icon={task.setPublic ? audiences[sharingOf(task)].icon : 'send'}
              variant={task.setPublic ? 'secondary' : 'primary'}
              loading={busy === 'share'}
              disabled={busy === 'delete'}
              onPress={() => setChoosing(true)}
            />
          </View>
        )
      }
    >
      {editing ? (
        <EntryForm draft={draft} onChange={change} error={error} saving={busy === 'save'} />
      ) : (
        <EntryDetails task={task} onEdit={startEdit} />
      )}
      <CardSheet card={card} onClose={() => setCard(null)} />
      <AudienceSheet visible={choosing} value={sharingOf(task)} onPick={share} onClose={() => setChoosing(false)} />
    </Sheet>
  );
}

function EntryDetails({ task, onEdit }: { task: Task; onEdit: () => void }) {
  const { c } = useTheme();
  const { width } = useWindowDimensions();
  const { byKey } = useCategories();
  const use24h = useUse24h();
  const [viewing, setViewing] = useState<number | null>(null);
  const images = task.images ?? [];
  const date = entryDate(task);
  const inPost = useInGroupPost()(task._id);
  const shared = useAudiences()[sharingOf(task)];
  return (
    <>
      {images.length ? (
        <View style={{ marginHorizontal: -space.lg, marginBottom: space.xs }}>
          <PhotoCarousel images={images} width={width} inset={space.lg} onPress={setViewing} />
        </View>
      ) : (
        <Tap haptic accessibilityLabel="Add photos" onPress={onEdit}>
          <Panel tone="sand" grain style={{ alignItems: 'center', gap: space.sm }}>
            <View pointerEvents="none">
              <CircleButton icon="add" label="" color={c.sand} iconColor={c.onSand} />
            </View>
            <Text variant="subtitle">Add photos</Text>
            <Text variant="small" muted>Capture the moment</Text>
          </Panel>
        </Tap>
      )}
      <Panel style={{ gap: space.md }}>
        <Text variant="h1">{task.taskTitle}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.sm }}>
          <CategoryChip category={byKey(task.category)} />
          <Badge icon="schedule" label={formatRange(task.timeRange, use24h)} color={c.circle} />
          {date && <Badge icon="event" label={`${formatDay(date)}, ${date.getFullYear()}`} color={c.circle} />}
          {!!task.place && <Badge icon="place" label={task.place} color={c.circle} />}
          {!!task.people?.length && <Badge icon="group" label={withNames(task.people)} color={c.circle} />}
          {(task.setPublic || !inPost) && <Badge icon={shared.icon} label={shared.label} color={task.setPublic ? undefined : c.circle} />}
          {inPost && <Badge icon="collections" label="In a post" />}
        </View>
        {task.song ? (
          <SongPill song={task.song} id={`entry:${task._id}`} loop />
        ) : (
          <Row icon="music-note" title="Add a song" hint="Pick the part that plays" onPress={onEdit} />
        )}
      </Panel>
      <Panel tone="soft" style={{ gap: space.sm }}>
        <Text variant="label" muted>Notes</Text>
        <Text muted={!task.description} selectable={!!task.description}>{task.description || 'No notes yet. Tap edit to write some.'}</Text>
      </Panel>
      <ImageViewer images={images} index={viewing} onClose={() => setViewing(null)} />
    </>
  );
}

function EntryForm({ draft, onChange, error, saving }: {
  draft: Draft; onChange: (patch: Partial<Draft>) => void; error: string | null; saving: boolean;
}) {
  const audiences = useAudiences();
  return (
    <View pointerEvents={saving ? 'none' : 'auto'} style={{ gap: space.xs, opacity: saving ? 0.6 : 1 }}>
      <ErrorNote message={error} />
      <Panel>
        <PhotoEditor photos={draft.photos} onChange={(photos) => onChange({ photos })} disabled={saving} />
      </Panel>
      <ExtrasPanel value={draft.extras} onChange={(extras) => onChange({ extras })} />
      <Panel style={{ gap: space.lg }}>
        <Field label="Title" value={draft.title} onChangeText={(title) => onChange({ title })} autoCapitalize="sentences" />
        <View>
          <FieldLabel>Category</FieldLabel>
          <CategoryPicker selected={draft.category} onSelect={(category) => onChange({ category })} />
        </View>
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <TimeField label="Started" icon="play-circle-outline" value={draft.start} onChange={(start) => onChange({ start })} />
          <TimeField label="Ended" icon="stop-circle" value={draft.end} onChange={(end) => onChange({ end })} />
        </View>
        <Field label="Notes" placeholder="How did it go?" multiline value={draft.notes} onChangeText={(notes) => onChange({ notes })} autoCapitalize="sentences" />
      </Panel>
      <Panel>
        <FieldLabel right={<Text variant="small" muted>{audiences[draft.sharing].hint}</Text>}>Who can see it</FieldLabel>
        <AudiencePicker value={draft.sharing} choices={['everyone', 'friends', 'me']} onChange={(sharing) => onChange({ sharing })} />
      </Panel>
    </View>
  );
}
