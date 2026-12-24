import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { IconName } from '@/lib/categories';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { CircleButton } from './buttons';

export type NavItem = { name: string; label: string; icon: IconName };

/** Chunky bottom panel with one circle per tab. */
export function NavPanel({ items, active, onSelect }: { items: NavItem[]; active: string; onSelect: (name: string) => void }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={{
        position: 'absolute', left: space.xs, right: space.xs, bottom: Math.max(insets.bottom - 12, space.xs),
        flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', padding: 14,
        backgroundColor: c.panel, borderRadius: radius.xl, borderCurve: 'continuous',
        shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 18, shadowOffset: { width: 0, height: 6 }, elevation: 6,
      }}
    >
      {items.map((item) => (
        <CircleButton key={item.name} size={56} icon={item.icon} label={item.label} active={item.name === active} onPress={() => onSelect(item.name)} />
      ))}
    </View>
  );
}
