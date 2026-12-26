import { View } from 'react-native';
import { Icon } from '@/components/buttons';
import { Tap } from '@/components/Tap';
import { Text } from '@/components/Text';
import { SKINS } from '@/features/clock/skins';
import { CLOCK_COLORS, setClockColor, useClockColor, type ClockColor } from '@/state/clockStyle';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

const NAMES: Record<ClockColor, string> = { task: 'Now', beige: 'Beige', brown: 'Brown', green: 'Green', olive: 'Olive', black: 'Black' };

/** The color of the clock and of the circle behind the character. Saved on this device. */
export function ClockColorPicker() {
  const { c } = useTheme();
  const picked = useClockColor();
  return (
    <View style={{ gap: space.md }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {CLOCK_COLORS.map((color) => {
          const on = color === picked;
          return (
            <Tap key={color} haptic accessibilityLabel={color === 'task' ? 'Follow the current task' : NAMES[color]} accessibilityState={{ selected: on }} onPress={() => setClockColor(color)} style={{ alignItems: 'center', gap: 4 }}>
              <View style={{ width: 48, height: 48, borderRadius: 24, padding: 3, borderWidth: 2, borderColor: on ? c.accent : 'transparent' }}>
                <View style={{ flex: 1, borderRadius: 20, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: c.outline, backgroundColor: color === 'task' ? c.circle : SKINS[color].face }}>
                  {color === 'task' && <Icon name="auto-awesome" size={18} />}
                </View>
              </View>
              <Text variant="tiny" muted={!on}>{NAMES[color]}</Text>
            </Tap>
          );
        })}
      </View>
      <Text variant="small" muted>{picked === 'task' ? 'Takes the color of what you are doing now.' : 'Stays this color all day.'}</Text>
    </View>
  );
}
