import { useEffect, type ReactNode } from 'react';
import { AppState, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { CircleButton, Icon } from '@/components/buttons';
import { Photo } from '@/components/photos/Photo';
import { Tap } from '@/components/Tap';
import { Text } from '@/components/Text';
import type { Song } from '@/lib/types';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { playSong, setMuted, stopSong, toggleSong, useIsPlaying, useMuted } from './player';

/** A song with its cover as a little record. Tap to hear the chosen part, `loop` to repeat it. `small` fits it on one line. `right` holds buttons. */
export function SongPill({ song, id, loop, small, color, onPress, right }: {
  song: Song; id: string; loop?: boolean; small?: boolean; color?: string; onPress?: () => void; right?: ReactNode;
}) {
  const { c } = useTheme();
  const disc = small ? 28 : 46;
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
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: small ? 4 : 6, paddingRight: small ? 4 : space.sm, borderRadius: radius.full, backgroundColor: color ?? c.circle }}>
      <Tap
        haptic
        scaleTo={0.98}
        accessibilityLabel={`${playing ? 'Stop' : 'Play'} ${song.title} by ${song.artist}`}
        accessibilityState={{ selected: playing }}
        onPress={onPress ?? (() => toggleSong(id, song, loop))}
        style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: small ? space.sm : space.md }}
      >
        <View>
          <Animated.View style={spin}>
            <Photo uri={song.artwork} style={{ width: disc, height: disc, borderRadius: disc / 2 }} />
          </Animated.View>
          <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ width: small ? 16 : 24, height: small ? 16 : 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c.panel }}>
              <Icon name={playing ? 'stop' : 'play-arrow'} size={small ? 11 : 16} />
            </View>
          </View>
        </View>
        {small ? (
          <Text variant="small" numberOfLines={1} style={{ flex: 1 }}>
            {song.title}
            <Text variant="small" muted>{` · ${song.artist}`}</Text>
          </Text>
        ) : (
          <View style={{ flex: 1 }}>
            <Text variant="label" numberOfLines={1}>{song.title}</Text>
            <Text variant="small" muted numberOfLines={1}>{song.artist}</Text>
          </View>
        )}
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
      small
      color={c.panel}
      onPress={playing ? () => stopSong(id) : play}
      right={
        <CircleButton
          size={28}
          icon={muted ? 'volume-off' : 'volume-up'}
          label={muted ? 'Unmute songs' : 'Mute songs'}
          color={c.circle}
          onPress={muted ? play : () => setMuted(true)}
        />
      }
    />
  );
}
