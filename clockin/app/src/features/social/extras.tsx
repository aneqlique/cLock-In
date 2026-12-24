import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { api, errorMessage, type PostExtras } from '@/api';
import { CircleButton } from '@/components/buttons';
import { confirm, toast } from '@/components/feedback';
import { ErrorNote, Row } from '@/components/fields';
import { Panel } from '@/components/Panel';
import { Sheet } from '@/components/Sheet';
import type { Post } from '@/lib/types';
import { useRefreshTasks } from '@/state/data';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';
import { PlaceSheet } from './PlaceSheet';
import { stopSong } from './player';
import { usePatchPost } from './posts';
import { SongPart } from './SongPart';
import { SongPill } from './SongPill';
import { SongSheet } from './SongSheet';

const DRAFT = 'draft';

export const extrasOf = (from?: Partial<PostExtras>): PostExtras => ({ song: from?.song ?? null, place: from?.place ?? null });

/** Only the ones that changed. */
export const changedExtras = (before: PostExtras, after: PostExtras): Partial<PostExtras> => ({
  ...(JSON.stringify(before.song) !== JSON.stringify(after.song) && { song: after.song }),
  ...(before.place !== after.place && { place: after.place }),
});

/** Adds a song and a place to a post or Journal entry. */
export function ExtrasPanel({ value, onChange }: { value: PostExtras; onChange: (value: PostExtras) => void }) {
  const { c } = useTheme();
  const [open, setOpen] = useState<'song' | 'place' | null>(null);
  const { song, place } = value;
  const remove = (label: string, onPress: () => void) => <CircleButton size={36} icon="close" label={label} color={c.panel} onPress={onPress} />;
  return (
    <Panel style={{ gap: space.xs }}>
      {song ? (
        <View style={{ gap: space.md, paddingBottom: space.sm }}>
          <SongPill song={song} id={DRAFT} loop right={remove('Remove song', () => { stopSong(); onChange({ ...value, song: null }); })} />
          <SongPart song={song} id={DRAFT} onChange={(next) => onChange({ ...value, song: next })} />
        </View>
      ) : (
        <Row icon="music-note" title="Add a song" hint="Pick the part that plays" onPress={() => setOpen('song')} />
      )}
      <Row
        icon="place"
        title={place ?? 'Add a place'}
        hint={place ? 'Tap to change' : 'Type it, or use where you are'}
        onPress={() => setOpen('place')}
        right={place ? <CircleButton size={36} icon="close" label="Remove place" onPress={() => onChange({ ...value, place: null })} /> : undefined}
      />
      <SongSheet visible={open === 'song'} onClose={() => setOpen(null)} onPick={(next) => onChange({ ...value, song: next })} />
      <PlaceSheet visible={open === 'place'} value={place} onClose={() => setOpen(null)} onPick={(next) => onChange({ ...value, place: next })} />
    </Panel>
  );
}

/** Song and place for a post that mirrors one Journal entry. Null `post` means closed. */
export function ExtrasSheet({ post, onClose }: { post: Post | null; onClose: () => void }) {
  return post ? <Extras key={post._id} post={post} onClose={onClose} /> : null;
}

function Extras({ post, onClose }: { post: Post; onClose: () => void }) {
  useEffect(() => stopSong(), []); // the post behind the sheet may be playing
  const patch = usePatchPost();
  const refresh = useRefreshTasks();
  const [value, setValue] = useState(() => extrasOf(post));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const close = async () => {
    if (busy) return;
    const dirty = JSON.stringify(value) !== JSON.stringify(extrasOf(post));
    if (dirty && !(await confirm({ title: 'Discard changes?', message: "They haven't been saved.", confirmLabel: 'Discard', destructive: true }))) return;
    stopSong();
    onClose();
  };

  const save = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const { song, place } = await api.updatePost(post._id, changedExtras(extrasOf(post), value));
      patch(post._id, { song, place });
      refresh().catch(() => {}); // the Journal entry changed too
      stopSong();
      toast('Post updated');
      onClose();
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  };

  return (
    <Sheet visible onClose={close} title="Song and place" action={{ label: 'Save', onPress: save, loading: busy }}>
      <ErrorNote message={error} />
      <ExtrasPanel value={value} onChange={setValue} />
    </Sheet>
  );
}
