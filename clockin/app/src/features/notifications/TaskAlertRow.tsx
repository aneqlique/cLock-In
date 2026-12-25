import { View } from 'react-native';
import { CircleButton, Icon } from '@/components/buttons';
import { Tap } from '@/components/Tap';
import { Text } from '@/components/Text';
import { categoryIcon } from '@/lib/categories';
import { formatDay, formatRange, isSameDay, timeAgo } from '@/lib/dates';
import type { TaskAlert } from '@/lib/reminders';
import { useCategories } from '@/state/data';
import { useUse24h } from '@/state/session';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, radius, space } from '@/theme/tokens';

/** One of your own tasks in the notifications. The check marks it done right there. */
export function TaskAlertRow({ alert, now, isNew, onPress, onDone }: {
  alert: TaskAlert; now: Date; isNew: boolean; onPress: () => void; onDone: () => void;
}) {
  const { c, tint, onTint } = useTheme();
  const { byKey } = useCategories();
  const use24h = useUse24h();
  const { task, kind, at } = alert;
  const category = byKey(task.category);
  const left = Math.max(1, Math.ceil((task.end.getTime() - now.getTime()) / 60000));
  const [before, after] = kind === 'ended' ? ['Did you finish ', '?'] : ['', ` ends in ${left} min`];
  const when = [!isSameDay(task.start, now) && formatDay(task.start), formatRange(task.raw.timeRange, use24h)].filter(Boolean).join(' · ');
  const time = timeAgo(at.toISOString(), now);
  return (
    <View
      style={{
        flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, minHeight: 76,
        borderRadius: radius.lg, borderCurve: 'continuous', backgroundColor: isNew ? c.sandSoft : c.panel,
      }}
    >
      <Tap
        scaleTo={0.98}
        accessibilityLabel={`${isNew ? 'New. ' : ''}${before}${task.title}${after} ${when}. ${time}`}
        accessibilityHint="Opens the Clock"
        onPress={onPress}
        style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md }}
      >
        <View style={{ width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center', backgroundColor: tint(category.color) }}>
          <Icon name={categoryIcon(category.icon)} size={22} color={onTint(category.color)} />
        </View>
        <View style={{ flex: 1, gap: 1 }}>
          <Text numberOfLines={3}>
            {before}<Text style={{ fontFamily: fonts.bold }}>{task.title}</Text>{after}
          </Text>
          <Text variant="small" muted numberOfLines={1}>{when}</Text>
          <Text variant="small" muted>{time}</Text>
        </View>
      </Tap>
      <CircleButton icon="check" label={`${task.title}, done`} active onPress={onDone} />
    </View>
  );
}
