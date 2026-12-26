import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { api, errorMessage } from '@/api';
import { Button, Chip, CircleButton, Icon } from '@/components/buttons';
import { EmptyState, Skeleton, confirm, toast } from '@/components/feedback';
import { Panel } from '@/components/Panel';
import { HeaderPanel, Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { TaskSheet } from '@/features/clock/TaskSheet';
import { useFinishTask } from '@/features/clock/useFinishTask';
import { useHiddenTasks } from '@/features/clock/useHiddenTasks';
import { categoryIcon } from '@/lib/categories';
import { addDays, dateKey, formatDay, formatRange, isSameDay } from '@/lib/dates';
import { isOnClock, missedTasks, toClockTask, type ClockTask } from '@/lib/tasks';
import type { Task } from '@/lib/types';
import { useCategories, useClockTasks, useNow, usePatchTask, useRefreshTasks, useSeries } from '@/state/data';
import { useUse24h, useUser } from '@/state/session';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

/** Unfinished tasks from the last two weeks: mark them done, move them to today, or let them go. */
export default function MissedScreen() {
  const router = useRouter();
  const user = useUser();
  const now = useNow();
  const queries = useQueryClient();
  const refresh = useRefreshTasks();
  const patchTask = usePatchTask();
  const finishTask = useFinishTask();
  const { clockTasks, isPending, isError, error } = useClockTasks();
  const series = useSeries();
  const { hidden } = useHiddenTasks(user._id);
  const [refreshing, setRefreshing] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [moving, setMoving] = useState<{ key: number; open: boolean; task: ClockTask | null }>({ key: 0, open: false, task: null });

  const missed = useMemo(() => missedTasks(clockTasks, now), [clockTasks, now]);
  const today = useMemo(() => clockTasks.filter((t) => isOnClock(t, now)), [clockTasks, now]);
  const days = [...new Set(missed.map((t) => dateKey(t.start)))].map((key) => missed.filter((t) => dateKey(t.start) === key));

  const pullToRefresh = async () => {
    setRefreshing(true);
    await refresh().catch(() => {});
    setRefreshing(false);
  };

  const finish = async (task: ClockTask) => {
    // It belongs to the day it was planned for
    const saved = await finishTask(task, task.end);
    const done = saved && toClockTask(saved);
    if (done) toast(`Nice! "${task.title}" is done.`, { label: 'Undo', onPress: () => void finishTask(done) });
  };

  const letGo = async (tasks: ClockTask[]) => {
    const one = tasks.length === 1;
    const ok = await confirm({
      title: one ? 'Let this one go?' : `Let all ${tasks.length} go?`,
      message: `${one ? `"${tasks[0].title}"` : 'These tasks'} will be deleted. This action cannot be undone.`,
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (!ok) return;
    if (!one) setClearing(true);
    const before = queries.getQueriesData<Task[]>({ queryKey: ['tasks'] });
    tasks.forEach((t) => patchTask(t.id, null));
    const results = await Promise.allSettled(tasks.map((t) => api.deleteTask(t.id)));
    const failed = results.find((r) => r.status === 'rejected');
    if (failed) {
      before.forEach(([key, data]) => queries.setQueryData(key, data));
      toast(`Couldn't delete ${one ? 'the task' : 'all of them'}. ${errorMessage(failed.reason)}`);
    }
    await refresh().catch(() => {}); // after a failure, this brings back only what's still there
    setClearing(false);
  };

  return (
    <>
      <Screen
        tabs={false}
        onRefresh={pullToRefresh}
        refreshing={refreshing}
        header={
          <HeaderPanel
            title="From earlier days"
            subtitle={missed.length ? `${missed.length} unfinished` : undefined}
            left={<CircleButton icon="arrow-back" label="Back" onPress={() => router.back()} />}
          />
        }
      >
        {isPending ? (
          [0, 1, 2].map((i) => <Skeleton key={i} height={140} />)
        ) : isError && !clockTasks.length ? (
          <EmptyState icon="cloud-off" title="Couldn't load your tasks" message={errorMessage(error)} actionLabel="Try again" onAction={pullToRefresh} />
        ) : !missed.length ? (
          <EmptyState icon="task-alt" title="Nothing left behind" message="Unfinished tasks from the last two weeks show up here." />
        ) : (
          <>
            {days.map((tasks) => (
              <View key={dateKey(tasks[0].start)} style={{ gap: space.xs }}>
                <Text variant="title" accessibilityRole="header" style={{ paddingHorizontal: space.lg, paddingTop: space.md, paddingBottom: 4 }}>
                  {isSameDay(tasks[0].start, addDays(now, -1)) ? 'Yesterday' : formatDay(tasks[0].start)}
                </Text>
                {tasks.map((t) => (
                  <MissedCard
                    key={t.id}
                    task={t}
                    onDone={() => void finish(t)}
                    onToday={() => setMoving((m) => ({ key: m.key + 1, open: true, task: t }))}
                    onLetGo={() => void letGo([t])}
                  />
                ))}
              </View>
            ))}
            {missed.length > 1 && (
              <Button label="Let them all go" variant="secondary" loading={clearing} onPress={() => void letGo(missed)} style={{ marginTop: space.md }} />
            )}
          </>
        )}
      </Screen>
      {moving.key > 0 && (
        <TaskSheet
          key={moving.key}
          visible={moving.open}
          existing={moving.task}
          toToday
          tasks={today}
          hidden={hidden}
          series={series.data ?? []}
          onClose={() => setMoving((m) => ({ ...m, open: false }))}
        />
      )}
    </>
  );
}

function MissedCard({ task, onDone, onToday, onLetGo }: { task: ClockTask; onDone: () => void; onToday: () => void; onLetGo: () => void }) {
  const { tint, onTint } = useTheme();
  const { byKey } = useCategories();
  const use24h = useUse24h();
  const category = byKey(task.category);
  return (
    <Panel style={{ gap: space.md, padding: space.lg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <View style={{ width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: tint(category.color) }}>
          <Icon name={categoryIcon(category.icon)} size={21} color={onTint(category.color)} />
        </View>
        <View style={{ flex: 1 }}>
          <Text variant="subtitle" numberOfLines={2}>{task.title}</Text>
          <Text variant="small" muted numberOfLines={1}>{`${category.name} · ${formatRange(task.raw.timeRange, use24h)}`}</Text>
        </View>
        <CircleButton size={40} icon="delete-outline" label={`Let ${task.title} go`} onPress={onLetGo} />
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        <Chip label="I did it" icon="check" selected tone="accent" onPress={onDone} />
        <Chip label="Do it today" icon="today" onPress={onToday} />
      </View>
    </Panel>
  );
}
