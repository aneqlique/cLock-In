import { View } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';
import { Creature } from '@/components/Creature';
import { Tap } from '@/components/Tap';
import { Text } from '@/components/Text';
import { setClockStyle, useClockStyle, type ClockStyle } from '@/state/clockStyle';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

const STYLES: { value: ClockStyle; label: string }[] = [
  { value: 'cute', label: 'Cute' },
  { value: 'classic', label: 'Classic' },
];

/** The two clock faces side by side. Saved on this device. */
export function ClockStylePicker() {
  const { c } = useTheme();
  const current = useClockStyle();
  return (
    <View style={{ flexDirection: 'row', gap: space.sm }}>
      {STYLES.map(({ value, label }) => {
        const on = value === current;
        const fg = on ? c.onAccent : c.text;
        const bg = on ? c.accent : c.circle;
        return (
          <Tap
            key={value}
            haptic
            accessibilityLabel={`${label} clock`}
            accessibilityState={{ selected: on }}
            onPress={() => setClockStyle(value)}
            style={{ flex: 1, alignItems: 'center', gap: space.md, paddingVertical: space.lg, borderRadius: radius.md, backgroundColor: bg }}
          >
            {value === 'cute' ? <Creature width={76} color={fg} handColor={bg} /> : <ClassicFace color={fg} />}
            <Text variant="label" color={fg}>{label}</Text>
          </Tap>
        );
      })}
    </View>
  );
}

function ClassicFace({ color }: { color: string }) {
  return (
    <Svg width={71} height={71} viewBox="0 0 100 100">
      <Circle cx={50} cy={50} r={45} stroke={color} strokeWidth={5} fill="none" />
      {Array.from({ length: 12 }, (_, i) => (
        <Line key={i} x1={50} y1={13} x2={50} y2={i % 3 ? 16 : 21} stroke={color} strokeWidth={3} strokeLinecap="round" transform={`rotate(${i * 30} 50 50)`} />
      ))}
      <Line x1={50} y1={50} x2={34} y2={38} stroke={color} strokeWidth={6} strokeLinecap="round" />
      <Line x1={50} y1={50} x2={70} y2={29} stroke={color} strokeWidth={4.5} strokeLinecap="round" />
      <Circle cx={50} cy={50} r={4.5} fill={color} />
    </Svg>
  );
}
