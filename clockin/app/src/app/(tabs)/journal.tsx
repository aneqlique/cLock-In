import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { errorMessage } from '@/api';
import { Chip, CircleButton } from '@/components/buttons';
import { EmptyState, Skeleton } from '@/components/feedback';
import { Field } from '@/components/fields';
import { Panel } from '@/components/Panel';
import { HeaderPanel, Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { Columns, EntryGrid } from '@/features/journal/EntryGrid';
import { JournalEntrySheet } from '@/features/journal/JournalEntrySheet';
import { LogTaskSheet } from '@/features/journal/LogTaskSheet';
import { MonthCalendar } from '@/features/journal/MonthCalendar';
import { matchesSearch } from '@/features/journal/search';
import { WeekStrip } from '@/features/journal/WeekStrip';
import { dateKey, formatDay, isSameDay } from '@/lib/dates';
import { entryDate } from '@/lib/tasks';
import type { Task } from '@/lib/types';
import { useCategories, useNow, useTasks } from '@/state/data';
import { formatSteps, useSteps } from '@/state/steps';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

/** The Journal tab: finished tasks, by the day they were finished. */
export default function JournalScreen() {
  const { c } = useTheme();
  const router = useRouter();
  const now = useNow();
  const { data, error, isPending, refetch } = useTasks();
  const { byKey } = useCategories();
  const [picked, setPicked] = useState<Date | null>(null); // null means today
  const [query, setQuery] = useState('');
  const [monthView, setMonthView] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [open, setOpen] = useState<Task | null>(null);
  const [logging, setLogging] = useState<Date | null>(null);
  const steps = useSteps();

  const entries = useMemo(
    () =>
      (data ?? [])
        .filter((t) => t.status === 'completed')
        .sort((a, b) => (entryDate(b)?.getTime() ?? 0) - (entryDate(a)?.getTime() ?? 0)),
    [data]
  );
  const byDay = useMemo(() => {
    const days = new Map<string, Task[]>();
    for (const t of entries) {
      const d = entryDate(t);
      if (d) days.set(dateKey(d), [...(days.get(dateKey(d)) ?? []), t]);
    }
    return days;
  }, [entries]);
  const marked = useMemo(() => new Set(byDay.keys()), [byDay]);

  const searching = query.trim().length > 0;
  const day = picked ?? now;
  const shown = entries.filter((t) => {
    if (searching) return matchesSearch(t, byKey(t.category), query);
    const d = entryDate(t);
    return d !== null && isSameDay(d, day);
  });

  const walked = searching ? undefined : steps?.[dateKey(day)];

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
            left={<CircleButton icon="insights" label="Your week" onPress={() => router.push('/insights')} />}
            right={
              <CircleButton
                icon={monthView ? 'view-week' : 'calendar-month'}
                label={monthView ? 'Show the week' : 'Show the month'}
                onPress={() => setMonthView(!monthView)}
              />
            }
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
        {!searching &&
          (monthView ? (
            <MonthCalendar today={now} selected={day} onSelect={select} byDay={byDay} />
          ) : (
            <WeekStrip today={now} selected={day} onSelect={select} marked={marked} />
          ))}

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56, paddingHorizontal: space.lg }}>
          <View style={{ flex: 1 }}>
            <Text variant="title">{searching ? 'Results' : picked ? formatDay(picked) : "Today's entries"}</Text>
            {!isPending && (
              <Text variant="small" muted>{`${shown.length} ${shown.length === 1 ? 'entry' : 'entries'}${walked ? ` · ${formatSteps(walked)}` : ''}`}</Text>
            )}
          </View>
          {picked && !searching && <Chip label="Today" icon="today" selected onPress={() => setPicked(null)} />}
          {!searching && day <= now && (
            <CircleButton icon="add" label="Log a finished task" color={c.sand} iconColor={c.onSand} onPress={() => setLogging(day)} />
          )}
        </View>

        {isPending ? (
          <Columns left={[<Skeleton key="a" height={230} />, <Skeleton key="b" height={170} />]} right={[<Skeleton key="c" height={170} />, <Skeleton key="d" height={230} />]} />
        ) : error && !data ? (
          <EmptyState icon="cloud-off" title="Couldn't load your journal" message={errorMessage(error)} actionLabel="Try again" onAction={() => refetch()} />
        ) : shown.length ? (
          <EntryGrid tasks={shown} onOpen={setOpen} />
        ) : searching ? (
          <EmptyState icon="search-off" title="No matches" message="Try a different word, category or date (e.g. 10/27/2026)." />
        ) : picked ? (
          <EmptyState icon="event-busy" title="Nothing journaled this day" message="Did something that day? Add it with the plus." />
        ) : (
          <EmptyState icon="auto-stories" title="Your journal starts here" message="Complete a task on the Clock and it will appear here, ready for photos and notes." />
        )}
      </Screen>
      {logging && <LogTaskSheet day={logging} onClose={() => setLogging(null)} />}
      <JournalEntrySheet task={open} onClose={() => setOpen(null)} />
    </>
  );
}
