import { useRef, type ReactNode } from 'react';
import { RefreshControl, ScrollView, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTabReselect } from '@/lib/reselect';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { Text } from './Text';

/** Space to leave at the bottom of tab screens for the floating nav panel. */
export const NAV_SPACE = 104;

/**
 * For a list under a HeaderPanel (itself inside `OverList`): it reaches up behind the
 * header's round corners, so what scrolls shows there instead of a plain background.
 */
export const BEHIND_HEADER = { style: { marginTop: -radius.xl }, top: radius.xl + space.xs };

export const OverList = ({ children }: { children: ReactNode }) => <View pointerEvents="box-none" style={{ zIndex: 1 }}>{children}</View>;

/** The top panel: title in the middle, circle buttons on both sides. */
export function HeaderPanel({ title, subtitle, left, right }: { title: string; subtitle?: string; left?: ReactNode; right?: ReactNode }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={{
        paddingTop: insets.top + 6, paddingBottom: 14, paddingHorizontal: space.lg, backgroundColor: c.panel,
        borderBottomLeftRadius: radius.xl, borderBottomRightRadius: radius.xl, borderCurve: 'continuous',
        flexDirection: 'row', alignItems: 'center', minHeight: insets.top + 72,
      }}
    >
      <View style={{ minWidth: 52, flexDirection: 'row' }}>{left}</View>
      <View style={{ flex: 1, alignItems: 'center', paddingHorizontal: space.sm }}>
        <Text variant="title" accessibilityRole="header" numberOfLines={1}>{title}</Text>
        {subtitle && <Text variant="small" muted numberOfLines={1}>{subtitle}</Text>}
      </View>
      <View style={{ minWidth: 52, flexDirection: 'row', justifyContent: 'flex-end', gap: space.xs }}>{right}</View>
    </View>
  );
}

type Props = {
  header: ReactNode;
  children: ReactNode;
  onRefresh?: () => void;
  refreshing?: boolean;
  /** False on pushed pages without the nav panel */
  tabs?: boolean;
};

/** Page shell: header panel on top, panels stacked in a scroll view. For long lists use FlatList with HeaderPanel. */
export function Screen({ header, children, onRefresh, refreshing = false, tabs = true }: Props) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const scroll = useRef<ScrollViewInstance>(null);
  useTabReselect(() => scroll.current?.scrollTo({ y: 0 }), refreshing ? undefined : onRefresh);
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <OverList>{header}</OverList>
      <ScrollView
        ref={scroll}
        style={BEHIND_HEADER.style}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.textMuted} progressViewOffset={BEHIND_HEADER.top} /> : undefined}
        contentContainerStyle={{ padding: space.xs, paddingTop: BEHIND_HEADER.top, gap: space.xs, paddingBottom: insets.bottom + (tabs ? NAV_SPACE : space.xl) }}
      >
        {children}
      </ScrollView>
    </View>
  );
}
