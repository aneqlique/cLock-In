import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { Badge, Icon } from '@/components/buttons';
import { CategoryChip } from '@/components/CategoryChip';
import { Grain } from '@/components/Panel';
import { Photo } from '@/components/photos/Photo';
import { Tap } from '@/components/Tap';
import { Text } from '@/components/Text';
import { categoryIcon } from '@/lib/categories';
import { useAudiences, useInGroupPost } from '@/features/social/audience';
import { formatRange } from '@/lib/dates';
import type { Task } from '@/lib/types';
import { useCategories } from '@/state/data';
import { useUse24h } from '@/state/session';
import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/tokens';

/** A finished task in the Journal grid: its photo, or a grainy panel in the category's tint. */
export function JournalCard({ task, onPress }: { task: Task; onPress: () => void }) {
  const { c, tint, tintText } = useTheme();
  const { byKey } = useCategories();
  const use24h = useUse24h();
  const category = byKey(task.category);
  const time = formatRange(task.timeRange, use24h);
  const images = task.images ?? [];
  const audiences = useAudiences();
  const inPost = useInGroupPost()(task._id);
  const audience = audiences[task.audience ?? 'everyone'];
  const shared = task.setPublic ? { label: audience.label, icon: audience.icon } : inPost ? { label: 'In a post', icon: 'collections' as const } : null;
  const label = [task.taskTitle, category.name, time, shared && `shared: ${shared.label}`].filter(Boolean).join(', ');
  const card = { borderRadius: radius.lg, borderCurve: 'continuous', overflow: 'hidden' } as const;

  if (images.length) {
    return (
      <Tap haptic scaleTo={0.97} accessibilityLabel={label} onPress={onPress} style={[card, { aspectRatio: 0.74 }]}>
        <Photo uri={images[0]} style={StyleSheet.absoluteFill} />
        <Scrim />
        <View style={{ flex: 1, justifyContent: 'space-between', padding: 14 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <View>{shared && <Badge {...shared} />}</View>
            {images.length > 1 && <Badge label={String(images.length)} icon="photo-library" color="#0000008C" textColor="#FFFFFF" />}
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
            <View style={{ flex: 1, gap: 2 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Icon name={categoryIcon(category.icon)} size={12} color="#FFFFFF" />
                <Text variant="tiny" color="#FFFFFF" numberOfLines={1} style={{ flexShrink: 1 }}>{category.name}</Text>
              </View>
              <Text variant="subtitle" color="#FFFFFF" numberOfLines={2}>{task.taskTitle}</Text>
              <Text variant="small" color="#FFFFFFD9" numberOfLines={2}>{time}</Text>
            </View>
            <Arrow />
          </View>
        </View>
      </Tap>
    );
  }

  return (
    <Tap haptic scaleTo={0.97} accessibilityLabel={label} onPress={onPress} style={[card, { backgroundColor: c.panel, minHeight: 168 }]}>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: `${tint(category.color)}40` }]} />
      <Grain />
      <View pointerEvents="none" style={{ position: 'absolute', right: -16, top: -10, opacity: 0.16 }}>
        <Icon name={categoryIcon(category.icon)} size={112} color={tintText(category.color)} />
      </View>
      <View style={{ flex: 1, padding: 14, gap: 8 }}>
        <CategoryChip category={category} />
        {shared && <Badge {...shared} />}
        <View style={{ flex: 1 }} />
        {!!task.description && <Text variant="small" numberOfLines={5}>{task.description}</Text>}
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text variant="subtitle" numberOfLines={2}>{task.taskTitle}</Text>
            <Text variant="small" muted numberOfLines={2}>{time}</Text>
          </View>
          <Arrow />
        </View>
      </View>
    </Tap>
  );
}

/** Decoration: the whole card is the button. */
function Arrow() {
  const { c } = useTheme();
  return (
    <View style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: c.accent }}>
      <Icon name="chevron-right" size={18} color={c.onAccent} />
    </View>
  );
}

/** Darkens the bottom of a photo so white text stays readable on any picture. */
function Scrim() {
  return (
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" pointerEvents="none">
      <Defs>
        <LinearGradient id="scrim" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0.35" stopColor="#000000" stopOpacity={0} />
          <Stop offset="1" stopColor="#000000" stopOpacity={0.78} />
        </LinearGradient>
      </Defs>
      <Rect width="100%" height="100%" fill="url(#scrim)" />
    </Svg>
  );
}
