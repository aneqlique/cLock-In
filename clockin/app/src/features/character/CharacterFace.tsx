import { View } from 'react-native';
import { Grain } from '@/components/Panel';
import { Text } from '@/components/Text';
import { skinFor } from '@/features/clock/skins';
import { lookOf, statusAt } from '@/lib/character';
import { formatClock } from '@/lib/dates';
import { isActiveAt, type ClockTask } from '@/lib/tasks';
import { useClockColor } from '@/state/clockStyle';
import { useCategories } from '@/state/data';
import { useUse24h, useUser } from '@/state/session';
import { Character } from './Character';
import { RATIO } from './pictures';

/** Takes the place of the clock: your character, dressed for the current task. */
export function CharacterFace({ size, tasks, now }: { size: number; tasks: ClockTask[]; now: Date }) {
  const { byKey } = useCategories();
  const use24h = useUse24h();
  const look = lookOf(statusAt(tasks, now, byKey, useUser().character));
  const current = tasks.find((t) => isActiveAt(t, now));
  const allDone = tasks.length > 0 && tasks.every((t) => t.done);
  const skin = skinFor({ color: useClockColor(), hour: now.getHours(), allDone, tint: current ? byKey(current.category).color : undefined });
  const circle = size - 64;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'flex-end' }}>
      <View style={{ position: 'absolute', top: 0, width: circle, height: circle, borderRadius: circle / 2, overflow: 'hidden', backgroundColor: skin.face }}>
        <Grain opacity={0.7} />
      </View>
      <Character look={look} width={(circle - 26) / RATIO} cheers={tasks.filter((t) => t.done).length} />
      <Text variant="title" center style={{ marginTop: 8 }}>{look.label}</Text>
      <Text muted>{formatClock(now, use24h)}</Text>
    </View>
  );
}
