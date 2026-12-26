import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { IconName } from '@/lib/categories';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { CircleButton } from './buttons';

export type NavItem = { name: string; label: string; icon: IconName };

/** Small floating panel with one circle per tab. `news` is how many new things wait on a tab, shown as a dot. */
export function NavPanel({ items, active, news = {}, onSelect }: {
  items: NavItem[]; active: string; news?: Record<string, number>; onSelect: (name: string) => void;
}) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={{
        position: 'absolute', left: space.xxl, right: space.xxl, bottom: Math.max(insets.bottom - 14, Math.min(insets.bottom, 20), space.sm),
        flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', padding: 7,
        backgroundColor: c.panel, borderRadius: radius.full, borderCurve: 'continuous',
        shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 18, shadowOffset: { width: 0, height: 6 }, elevation: 6,
      }}
    >
      {items.map((item) => (
        <CircleButton
          key={item.name}
          size={44}
          icon={item.icon}
          label={news[item.name] ? `${item.label}, ${news[item.name]} new` : item.label}
          dot={news[item.name] && item.name !== active ? c.danger : undefined}
          active={item.name === active}
          onPress={() => onSelect(item.name)}
        />
      ))}
    </View>
  );
}
