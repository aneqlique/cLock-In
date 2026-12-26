import type { ReactNode } from 'react';
import { View } from 'react-native';
import { Icon } from '@/components/buttons';
import { Creature } from '@/components/Creature';
import { Text } from '@/components/Text';
import { categoryIcon } from '@/lib/categories';
import type { Category } from '@/lib/types';
import { palette, tintOn } from '@/theme/tokens';

/** Drawn at this size, saved three times as big: 1080 × 1920. */
export const STORY = { width: 360, height: 640 };

/** `panel` holds the text on top of `fill`. */
export type Backdrop = { name: string; fill: string; ink: string; panel: string; dark: boolean };
export const BACKDROPS: Backdrop[] = [
  { name: 'Beige', fill: palette.cream, ink: palette.ink, panel: '#FBFAF8', dark: false },
  { name: 'Brown', fill: '#432B1D', ink: palette.cream, panel: '#5A4031', dark: true },
  { name: 'Dark green', fill: '#354024', ink: palette.cream, panel: '#4A5638', dark: true },
  { name: 'Olive', fill: '#889063', ink: palette.ink, panel: '#D3D7BD', dark: false },
  { name: 'Black', fill: palette.black, ink: palette.cream, panel: '#2A2B2E', dark: true },
];

/** How a picture is laid out. All but the card put the words straight on the picture. */
export const TEMPLATES = [
  { key: 'card', label: 'Card', icon: 'crop-portrait' },
  { key: 'list', label: 'List', icon: 'format-list-bulleted' },
  { key: 'side', label: 'Side', icon: 'vertical-split' },
  { key: 'big', label: 'Big', icon: 'format-size' },
  { key: 'clocks', label: 'Clocks', icon: 'schedule' },
  { key: 'edge', label: 'Edge', icon: 'brightness-3' },
  { key: 'ring', label: 'Ring', icon: 'donut-large' },
] as const;
export type Template = (typeof TEMPLATES)[number]['key'];

/** Text that ignores the phone's text size, so every picture fits. */
export const Label = (props: { children: ReactNode } & Parameters<typeof Text>[0]) => <Text allowFontScaling={false} {...props} />;

export const Wordmark = ({ ink, hands }: { ink: string; hands: string }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
    <Creature width={26} color={ink} handColor={hands} />
    <Label variant="subtitle" color={ink}>cLock-In</Label>
  </View>
);

/** The kind of task as a big badge, for when there's no photo and no character. */
export function KindBadge({ category, size, dark }: { category: Category; size: number; dark: boolean }) {
  const tint = tintOn(dark, category.color);
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: tint.fill }}>
      <Icon name={categoryIcon(category.icon)} size={size * 0.46} color={tint.on} />
    </View>
  );
}
