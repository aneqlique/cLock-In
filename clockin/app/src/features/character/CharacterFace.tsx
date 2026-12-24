import { View } from 'react-native';
import { Text } from '@/components/Text';
import { lookOf, statusAt } from '@/lib/character';
import { formatClock } from '@/lib/dates';
import type { ClockTask } from '@/lib/tasks';
import { useCategories } from '@/state/data';
import { useUse24h, useUser } from '@/state/session';
import { Character } from './Character';
import { RATIO } from './pictures';

/** Takes the place of the clock: your character, dressed for the current task. */
export function CharacterFace({ size, tasks, now }: { size: number; tasks: ClockTask[]; now: Date }) {
  const { byKey } = useCategories();
  const use24h = useUse24h();
  const look = lookOf(statusAt(tasks, now, byKey, useUser().character));
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'flex-end' }}>
      <Character look={look} width={(size - 64) / RATIO} cheers={tasks.filter((t) => t.done).length} />
      <Text variant="title" center style={{ marginTop: 8 }}>{look.label}</Text>
      <Text muted>{formatClock(now, use24h)}</Text>
    </View>
  );
}
