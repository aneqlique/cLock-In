import { useFocusEffect } from 'expo-router';
import { useCallback, useRef } from 'react';
import { AppState, type FlatListProps } from 'react-native';
import type { Post } from '@/lib/types';
import { isMuted, muteReady, playSong, stopSong } from './player';

type Viewability = Required<Pick<FlatListProps<Post>, 'onViewableItemsChanged' | 'viewabilityConfig'>>;

const viewabilityConfig: Viewability['viewabilityConfig'] = { itemVisiblePercentThreshold: 60, minimumViewTime: 250 };

/** Plays the song of the post you're looking at, unless songs are muted. Spread the result on the list. */
export function useAutoplay(): Viewability {
  const showing = useRef<Post | null>(null);
  const focused = useRef(false);

  const play = useCallback(async () => {
    await muteReady;
    const post = showing.current;
    if (post?.song && focused.current && !isMuted()) void playSong(post._id, post.song, { loop: true, auto: true });
  }, []);

  useFocusEffect(
    useCallback(() => {
      focused.current = true;
      void play();
      const back = AppState.addEventListener('change', (state) => state === 'active' && void play());
      return () => {
        focused.current = false;
        back.remove();
        stopSong();
      };
    }, [play])
  );

  const onViewableItemsChanged = useCallback<NonNullable<Viewability['onViewableItemsChanged']>>(
    ({ viewableItems }) => {
      const next = viewableItems.find((v) => v.item.song)?.item ?? null;
      const before = showing.current;
      showing.current = next;
      if (next?._id === before?._id) return;
      if (before) stopSong(before._id);
      void play();
    },
    [play]
  );

  return { onViewableItemsChanged, viewabilityConfig };
}
