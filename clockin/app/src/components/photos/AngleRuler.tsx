import * as Haptics from 'expo-haptics';
import { useRef, useState } from 'react';
import { View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { MAX_TILT } from '@/lib/crop';
import { useTheme } from '@/theme/ThemeProvider';
import { Tap } from '../Tap';
import { Text } from '../Text';

const STEP = 7; // points per degree
const TICKS = Array.from({ length: MAX_TILT * 2 + 1 }, (_, i) => i - MAX_TILT);

/** Slide it to straighten a photo, a degree at a time. Tap the number to go back to 0. */
export function AngleRuler({ value, onChange }: { value: number; onChange: (degrees: number) => void }) {
  const { c } = useTheme();
  const [width, setWidth] = useState(0);
  const start = useRef(0);
  const set = (next: number) => {
    const degrees = Math.min(MAX_TILT, Math.max(-MAX_TILT, Math.round(next)));
    if (degrees === value) return;
    if (degrees === 0) Haptics.selectionAsync().catch(() => {});
    onChange(degrees);
  };
  const pan = Gesture.Pan()
    .runOnJS(true)
    .onBegin(() => { start.current = value; })
    .onUpdate((e) => set(start.current - e.translationX / STEP));

  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Tap hitSlop={8} disabled={!value} accessibilityLabel={`${value} degrees. Set to 0`} onPress={() => onChange(0)}>
        <Text variant="label" color={value ? c.text : c.textMuted}>{value > 0 ? `+${value}°` : `${value}°`}</Text>
      </Tap>
      <GestureDetector gesture={pan}>
        <View
          collapsable={false}
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel="Straighten"
          accessibilityValue={{ text: `${value} degrees` }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={({ nativeEvent }) => set(value + (nativeEvent.actionName === 'increment' ? 1 : -1))}
          onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
          style={{ alignSelf: 'stretch', height: 40, overflow: 'hidden' }}
        >
          {TICKS.map((t) => (
            <View
              key={t}
              style={{
                position: 'absolute', left: width / 2 + (t - value) * STEP - 1, top: t % 5 ? 16 : 11, width: 2, height: t % 5 ? 10 : 20, borderRadius: 1,
                backgroundColor: t === 0 ? c.text : c.outline,
              }}
            />
          ))}
          <View style={{ position: 'absolute', left: width / 2 - 2, top: 4, width: 4, height: 34, borderRadius: 2, backgroundColor: c.sand }} />
        </View>
      </GestureDetector>
    </View>
  );
}
