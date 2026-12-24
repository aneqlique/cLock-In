import { useEffect, type ReactNode } from 'react';
import { AppState, Linking, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { CircleButton, Icon } from '@/components/buttons';
import { toast } from '@/components/feedback';
import { Photo } from '@/components/photos/Photo';
import { Tap } from '@/components/Tap';
import { Text } from '@/components/Text';
import type { Song } from '@/lib/types';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { playSong, setMuted, stopSong, toggleSong, useIsPlaying, useMuted } from './player';

const DISC = 46;

/** A song with its cover as a little record. Tap to hear the chosen part, `loop` to repeat it. `right` holds buttons. */
export function SongPill({ song, id, loop, onPress, right }: {
  song: Song; id: string; loop?: boolean; onPress?: () => void; right?: ReactNode;
}) {
  const { c } = useTheme();
  const playing = useIsPlaying(id);
  const still = useReducedMotion();
  const turn = useSharedValue(0);
  const spin = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.value}deg` }] }));

  useEffect(() => {
    if (!playing) return;
    if (!still) turn.value = withRepeat(withTiming(turn.value + 360, { duration: 5000, easing: Easing.linear }), -1);
    const leaving = AppState.addEventListener('change', (state) => state === 'background' && stopSong(id));
    return () => {
      cancelAnimation(turn);
      leaving.remove();
      stopSong(id); // scrolled far away, or removed. Does nothing if it already stopped.
    };
  }, [id, playing, still, turn]);

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: 6, paddingRight: space.sm, borderRadius: radius.full, backgroundColor: c.circle }}>
      <Tap
        haptic
        scaleTo={0.98}
        accessibilityLabel={`${playing ? 'Stop' : 'Play'} ${song.title} by ${song.artist}`}
        accessibilityState={{ selected: playing }}
        onPress={onPress ?? (() => toggleSong(id, song, loop))}
        style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md }}
      >
        <View>
          <Animated.View style={spin}>
            <Photo uri={song.artwork} style={{ width: DISC, height: DISC, borderRadius: DISC / 2 }} />
          </Animated.View>
          <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c.panel }}>
              <Icon name={playing ? 'stop' : 'play-arrow'} size={16} />
            </View>
          </View>
        </View>
        <View style={{ flex: 1 }}>
          <Text variant="label" numberOfLines={1}>{song.title}</Text>
          <Text variant="small" muted numberOfLines={1}>{song.artist}</Text>
        </View>
      </Tap>
      {right}
    </View>
  );
}

/** A post's song. It plays by itself on screen (see useAutoplay), so it comes with a mute button. */
export function PostSong({ song, id }: { song: Song; id: string }) {
  const { c } = useTheme();
  const playing = useIsPlaying(id);
  const muted = useMuted();
  const play = () => {
    setMuted(false);
    void playSong(id, song, { loop: true });
  };
  return (
    <SongPill
      song={song}
      id={id}
      onPress={playing ? () => stopSong(id) : play}
      right={
        <View style={{ flexDirection: 'row', gap: 6 }}>
          <CircleButton
            size={40}
            icon={muted ? 'volume-off' : 'volume-up'}
            label={muted ? 'Unmute songs' : 'Mute songs'}
            color={c.panel}
            onPress={muted ? play : () => setMuted(true)}
          />
          <CircleButton
            size={40}
            icon="open-in-new"
            label="Open in Apple Music"
            color={c.panel}
            onPress={() => Linking.openURL(song.link).catch(() => toast("Couldn't open Apple Music."))}
          />
        </View>
      }
    />
  );
}
