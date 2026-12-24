import { View } from 'react-native';
import { Button, Icon } from '@/components/buttons';
import { Panel } from '@/components/Panel';
import { Text } from '@/components/Text';
import { categoryIcon } from '@/lib/categories';
import { formatClock, formatDuration } from '@/lib/dates';
import type { ClockTask } from '@/lib/tasks';
import { useCategories } from '@/state/data';
import { useUse24h } from '@/state/session';
import { useTheme } from '@/theme/ThemeProvider';
import { palette, space } from '@/theme/tokens';

export const minutesLeft = (t: ClockTask, now: Date) => Math.max(0, Math.ceil((t.end.getTime() - now.getTime()) / 60000));

/** The solid card: what's happening right now, or what comes next. */
export function NowCard({ current, next, now, onDone }: {
  current: ClockTask | null;
  next: ClockTask | null;
  now: Date;
  onDone: (task: ClockTask) => void;
}) {
  const { c, tint } = useTheme();
  const { byKey } = useCategories();
  const use24h = useUse24h();
  const shown = current ?? next;
  const category = shown && byKey(shown.category);
  const elapsed = current ? Math.min(1, (now.getTime() - current.start.getTime()) / (current.duration * 60000)) : 0;

  return (
    <Panel tone="accent" grain style={{ gap: space.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <View
          style={{
            width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center',
            backgroundColor: category ? tint(category.color) : c.sand,
          }}
        >
          <Icon name={category ? categoryIcon(category.icon) : 'wb-sunny'} size={24} color={palette.ink} />
        </View>
        <View style={{ flex: 1 }}>
          <Text variant="small" color={c.onAccentMuted}>{current ? 'Right now' : 'Free time'}</Text>
          <Text variant="title" color={c.onAccent} numberOfLines={1}>
            {current ? current.title : next ? next.title : 'Nothing else today'}
          </Text>
        </View>
        {shown && (
          <View style={{ alignItems: 'flex-end' }}>
            <Text variant="title" color={c.onAccent}>
              {current
                ? formatDuration(minutesLeft(current, now))
                : formatDuration(Math.ceil((shown.start.getTime() - now.getTime()) / 60000))}
            </Text>
            <Text variant="small" color={c.onAccentMuted}>
              {current ? 'left' : `until ${formatClock(shown.start, use24h)}`}
            </Text>
          </View>
        )}
      </View>
      {current && (
        <>
          <View
            accessibilityRole="progressbar"
            accessibilityValue={{ min: 0, max: 100, now: Math.round(elapsed * 100) }}
            style={{ height: 10, borderRadius: 5, overflow: 'hidden', backgroundColor: `${c.onAccent}26` }}
          >
            <View style={{ width: `${elapsed * 100}%`, height: '100%', borderRadius: 5, backgroundColor: c.sand }} />
          </View>
          <Button label="Mark done" icon="check" variant="secondary" onPress={() => onDone(current)} />
        </>
      )}
    </Panel>
  );
}
