import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { ActivityIndicator } from 'react-native';
import { CircleButton } from '@/components/buttons';
import { EmptyState } from '@/components/feedback';
import { Field } from '@/components/fields';
import { Panel } from '@/components/Panel';
import { Sheet } from '@/components/Sheet';
import { Text } from '@/components/Text';
import type { Song } from '@/lib/types';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';
import { stopSong } from './player';
import { SongPill } from './SongPill';
import { searchSongs } from './songs';

/** Searches Apple's catalog and picks a song. */
export function SongSheet({ visible, onPick, onClose }: { visible: boolean; onPick: (song: Song) => void; onClose: () => void }) {
  return visible ? <Search onPick={onPick} onClose={onClose} /> : null;
}

function Search({ onPick, onClose }: { onPick: (song: Song) => void; onClose: () => void }) {
  const { c } = useTheme();
  const [text, setText] = useState('');
  const [term, setTerm] = useState('');
  useEffect(() => {
    const wait = setTimeout(() => setTerm(text.trim()), 450);
    return () => clearTimeout(wait);
  }, [text]);
  const { data, isFetching, isError, refetch } = useQuery({
    queryKey: ['songs', term],
    queryFn: ({ signal }) => searchSongs(term, signal),
    enabled: term.length > 1,
    staleTime: 10 * 60_000,
    retry: false,
  });

  const finish = (song?: Song) => {
    stopSong();
    if (song) onPick(song);
    onClose();
  };

  return (
    <Sheet visible onClose={() => finish()} title="Add a song">
      <Panel style={{ gap: space.md }}>
        <Field
          icon="search"
          placeholder="Song or artist"
          value={text}
          onChangeText={setText}
          autoFocus
          autoCorrect={false}
          returnKeyType="search"
          onSubmitEditing={() => setTerm(text.trim())}
          right={isFetching ? <ActivityIndicator color={c.textMuted} /> : undefined}
        />
        {data?.map((song) => (
          <SongPill
            key={song.preview}
            id={`search:${song.preview}`}
            song={song}
            right={<CircleButton size={40} icon="add" label={`Add ${song.title} by ${song.artist}`} color={c.sand} iconColor={c.onSand} onPress={() => finish(song)} />}
          />
        ))}
        {data?.length === 0 && <EmptyState icon="search-off" title="No songs found" message="Try the artist's name too." />}
        {isError && <EmptyState icon="cloud-off" title="Couldn't search songs" message="Check your connection and try again." actionLabel="Try again" onAction={() => void refetch()} />}
        <Text variant="small" muted center>Tap a song to hear 30 seconds. Previews provided courtesy of iTunes.</Text>
      </Panel>
    </Sheet>
  );
}
