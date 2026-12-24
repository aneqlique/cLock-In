import type { ReactNode } from 'react';
import { View } from 'react-native';
import type { Task } from '@/lib/types';
import { space } from '@/theme/tokens';
import { JournalCard } from './JournalCard';

/** Journal entries in two columns. */
export function EntryGrid({ tasks, onOpen }: { tasks: Task[]; onOpen: (task: Task) => void }) {
  const card = (t: Task) => <JournalCard key={t._id} task={t} onPress={() => onOpen(t)} />;
  return (
    <Columns left={tasks.filter((_, i) => i % 2 === 0).map(card)} right={tasks.filter((_, i) => i % 2 === 1).map(card)} />
  );
}

export const Columns = ({ left, right }: { left: ReactNode[]; right: ReactNode[] }) => (
  <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.xs }}>
    <View style={{ flex: 1, gap: space.xs }}>{left}</View>
    <View style={{ flex: 1, gap: space.xs }}>{right}</View>
  </View>
);
