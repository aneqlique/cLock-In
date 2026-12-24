import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { errorMessage } from '@/api';
import { Chip, CircleButton } from '@/components/buttons';
import { EmptyState, Skeleton } from '@/components/feedback';
import { Field, PickerSheet } from '@/components/fields';
import { Panel } from '@/components/Panel';
import { HeaderPanel, Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { JournalCard } from '@/features/journal/JournalCard';
import { JournalEntrySheet } from '@/features/journal/JournalEntrySheet';
import { matchesSearch } from '@/features/journal/search';
import { WeekStrip } from '@/features/journal/WeekStrip';
import { dateKey, formatDay, isSameDay } from '@/lib/dates';
import { entryDate } from '@/lib/tasks';
import type { Task } from '@/lib/types';
import { useCategories, useNow, useTasks } from '@/state/data';
import { space } from '@/theme/tokens';

/** The Journal tab: finished tasks, by the day they were finished. */
export default function JournalScreen() {
  const now = useNow();
  const { data, error, isPending, refetch } = useTasks();
  const { byKey } = useCategories();
  const [picked, setPicked] = useState<Date | null>(null); // null means today
  const [query, setQuery] = useState('');
  const [picking, setPicking] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [open, setOpen] = useState<Task | null>(null);

  const entries = useMemo(
    () =>
      (data ?? [])
        .filter((t) => t.status === 'completed')
        .sort((a, b) => (entryDate(b)?.getTime() ?? 0) - (entryDate(a)?.getTime() ?? 0)),
    [data]
  );
  const marked = useMemo(
    () => new Set(entries.map(entryDate).filter((d): d is Date => d !== null).map(dateKey)),
    [entries]
  );

  const searching = query.trim().length > 0;
  const day = picked ?? now;
  const shown = entries.filter((t) => {
    if (searching) return matchesSearch(t, byKey(t.category), query);
    const d = entryDate(t);
    return d !== null && isSameDay(d, day);
  });

  const select = (d: Date) => setPicked(isSameDay(d, new Date()) ? null : d);
  const refresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  return (
    <>
      <Screen
        onRefresh={refresh}
        refreshing={refreshing}
        header={
          <HeaderPanel
            title="Journal"
            right={<CircleButton icon="calendar-month" label="Pick a date" onPress={() => setPicking(true)} />}
          />
        }
      >
        <Panel style={{ padding: space.sm }}>
          <Field
            icon="search"
            placeholder="Search all entries"
            accessibilityLabel="Search all entries"
            value={query}
            onChangeText={setQuery}
            autoCorrect={false}
            returnKeyType="search"
            right={searching && <CircleButton size={30} icon="close" label="Clear search" onPress={() => setQuery('')} />}
          />
        </Panel>
        {!searching && <WeekStrip today={now} selected={day} onSelect={select} marked={marked} />}

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56, paddingHorizontal: space.lg }}>
          <View style={{ flex: 1 }}>
            <Text variant="title">{searching ? 'Results' : picked ? formatDay(picked) : "Today's entries"}</Text>
            {!isPending && (
              <Text variant="small" muted>{`${shown.length} ${shown.length === 1 ? 'entry' : 'entries'}`}</Text>
            )}
          </View>
          {picked && !searching && <Chip label="Today" icon="today" selected onPress={() => setPicked(null)} />}
        </View>

        {isPending ? (
          <Columns left={[<Skeleton key="a" height={230} />, <Skeleton key="b" height={170} />]} right={[<Skeleton key="c" height={170} />, <Skeleton key="d" height={230} />]} />
        ) : error && !data ? (
          <EmptyState icon="cloud-off" title="Couldn't load your journal" message={errorMessage(error)} actionLabel="Try again" onAction={() => refetch()} />
        ) : shown.length ? (
          <Masonry tasks={shown} onOpen={setOpen} />
        ) : searching ? (
          <EmptyState icon="search-off" title="No matches" message="Try a different word, category or date (e.g. 10/27/2026)." />
        ) : picked ? (
          <EmptyState icon="event-busy" title="Nothing journaled this day" message="Completed tasks show up here on the day you finish them." />
        ) : (
          <EmptyState icon="auto-stories" title="Your journal starts here" message="Complete a task on the Clock and it will appear here, ready for photos and notes." />
        )}
      </Screen>
      <PickerSheet title="Pick a date" mode="date" open={picking} value={day} min={new Date(2020, 0, 1)} max={now} onClose={() => setPicking(false)} onPick={select} />
      <JournalEntrySheet task={open} onClose={() => setOpen(null)} />
    </>
  );
}

function Masonry({ tasks, onOpen }: { tasks: Task[]; onOpen: (task: Task) => void }) {
  const card = (t: Task) => <JournalCard key={t._id} task={t} onPress={() => onOpen(t)} />;
  return (
    <Columns left={tasks.filter((_, i) => i % 2 === 0).map(card)} right={tasks.filter((_, i) => i % 2 === 1).map(card)} />
  );
}

const Columns = ({ left, right }: { left: React.ReactNode[]; right: React.ReactNode[] }) => (
  <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.xs }}>
    <View style={{ flex: 1, gap: space.xs }}>{left}</View>
    <View style={{ flex: 1, gap: space.xs }}>{right}</View>
  </View>
);
