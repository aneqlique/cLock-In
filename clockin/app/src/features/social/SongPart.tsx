import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Segmented } from '@/components/buttons';
import { Text } from '@/components/Text';
import type { Song } from '@/lib/types';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { playSong, songPosition, useIsPlaying } from './player';
import { PART_LENGTHS, partStart, PREVIEW_SECONDS } from './songs';

const HEIGHT = 64;
const BARS = 45;

const clock = (seconds: number) => `0:${String(Math.floor(seconds)).padStart(2, '0')}`;

/** Drag the window over the preview to choose the part that plays. */
export function SongPart({ song, id, onChange }: { song: Song; id: string; onChange: (song: Song) => void }) {
  const { c } = useTheme();
  const playing = useIsPlaying(id);
  const [width, setWidth] = useState(0);
  const { start, length } = song;
  const perSecond = width / PREVIEW_SECONDS;
  const whole = length === PREVIEW_SECONDS;

  const left = useSharedValue(start);
  const from = useSharedValue(start);
  useEffect(() => {
    left.value = start;
  }, [left, start]);

  const change = (nextStart: number, nextLength = length) => {
    const next = { ...song, start: partStart(nextStart, nextLength), length: nextLength };
    left.value = next.start;
    if (next.start === start && next.length === length) return;
    onChange(next);
    void playSong(id, next, { loop: true });
  };

  const pan = Gesture.Pan()
    .enabled(!whole && width > 0)
    .activeOffsetX([-4, 4])
    .failOffsetY([-14, 14])
    .onStart(() => {
      from.value = left.value;
    })
    .onUpdate((e) => {
      left.value = Math.min(Math.max(from.value + e.translationX / perSecond, 0), PREVIEW_SECONDS - length);
    })
    .onEnd(() => {
      scheduleOnRN(change, left.value);
    });

  const windowStyle = useAnimatedStyle(() => ({ transform: [{ translateX: left.value * perSecond }] }));
  const headStyle = useAnimatedStyle(() => ({ transform: [{ translateX: songPosition.value * perSecond }] }));

  // Just a pattern so each song looks different: previews don't come with a real waveform
  const bars = useMemo(() => {
    const seed = [...song.preview].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) % 9973, 7);
    return Array.from({ length: BARS }, (_, i) => 0.25 + 0.65 * Math.abs(Math.sin(seed + i * 1.7) * Math.cos(seed * 0.3 + i * 0.6)));
  }, [song.preview]);

  return (
    <View style={{ gap: space.md }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 4 }}>
        <Text variant="label" muted>Part to play</Text>
        <Text variant="small" muted>{whole ? 'The whole clip' : `${clock(start)} to ${clock(start + length)}`}</Text>
      </View>
      <GestureDetector gesture={pan}>
        <View
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel="Part to play"
          accessibilityValue={{ text: `${clock(start)} to ${clock(start + length)}` }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={(e) => change(start + (e.nativeEvent.actionName === 'increment' ? 1 : -1))}
          onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
          style={{ height: HEIGHT, borderRadius: radius.md, borderCurve: 'continuous', backgroundColor: c.circle, overflow: 'hidden' }}
        >
          <Animated.View style={[{ position: 'absolute', top: 0, bottom: 0, width: length * perSecond, borderRadius: radius.md, borderCurve: 'continuous', backgroundColor: c.sandSoft, borderWidth: 3, borderColor: c.sand }, windowStyle]} />
          <View pointerEvents="none" style={{ position: 'absolute', inset: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', paddingHorizontal: 4 }}>
            {bars.map((h, i) => <View key={i} style={{ width: 3, height: h * (HEIGHT - 20), borderRadius: 2, backgroundColor: c.outline }} />)}
          </View>
          {playing && <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 6, bottom: 6, width: 3, marginLeft: -1.5, borderRadius: 2, backgroundColor: c.accent }, headStyle]} />}
        </View>
      </GestureDetector>
      <Segmented
        value={String(length)}
        onChange={(v) => change(start, Number(v))}
        options={PART_LENGTHS.map((n) => ({ value: String(n), label: `${n}s` }))}
      />
      {!whole && <Text variant="small" muted center>Drag the window to move it.</Text>}
    </View>
  );
}
