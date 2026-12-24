import type { PropsWithChildren } from 'react';
import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

type Tone = 'panel' | 'soft' | 'accent' | 'sand' | 'sage';

/** Fine paper grain over its parent, which needs overflow: hidden. */
export function Grain({ opacity = 0.5 }: { opacity?: number }) {
  return (
    // The wrapper matters: percentages ignore the parent's padding, insets don't.
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity }]}>
      <Image
        source={require('@assets/grain.png')}
        resizeMode="repeat"
        style={{ width: '100%', height: '100%' }}
        accessible={false}
      />
    </View>
  );
}

type Props = PropsWithChildren<{ tone?: Tone; color?: string; grain?: boolean; padded?: boolean; style?: StyleProp<ViewStyle> }>;

/** The big rounded block everything is built from. Stack panels with a `space.xs` gap. */
export function Panel({ tone = 'panel', color, grain, padded = true, style, children }: Props) {
  const { c } = useTheme();
  const fill = { panel: c.panel, soft: c.panelSoft, accent: c.accent, sand: c.sandSoft, sage: c.sage }[tone];
  return (
    <View
      style={[
        { backgroundColor: color ?? fill, borderRadius: radius.lg, borderCurve: 'continuous', overflow: 'hidden' },
        padded && { padding: space.xl },
        style,
      ]}
    >
      {grain && <Grain />}
      {children}
    </View>
  );
}
