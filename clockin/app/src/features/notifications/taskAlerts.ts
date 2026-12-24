import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';
import { taskAlerts, type TaskAlert } from '@/lib/reminders';
import { useClockTasks, useNow } from '@/state/data';
import { useUser } from '@/state/session';

const NONE: TaskAlert[] = [];

/** Tasks that are ending soon or whose time is up, newest first, and which of them you've seen on this device. */
export function useTaskAlerts() {
  const { _id, notificationSettings: settings } = useUser();
  const { clockTasks } = useClockTasks();
  const now = useNow();
  const queries = useQueryClient();
  const off = settings?.enabled === false || settings?.taskReminders === false;
  const alerts = useMemo(() => (off ? NONE : taskAlerts(clockTasks, now)), [off, clockTasks, now]);

  const storageKey = `task_alerts_seen_${_id}`;
  const { data: seen } = useQuery({
    queryKey: ['task-alerts-seen', _id],
    queryFn: async () => Number(await AsyncStorage.getItem(storageKey)) || 0,
    staleTime: Infinity,
    gcTime: Infinity,
  });
  // Nothing counts as new until we know what was seen
  const unseen = useMemo(() => (seen === undefined ? NONE : alerts.filter((a) => a.at.getTime() > seen)), [alerts, seen]);

  const markSeen = useCallback(() => {
    if (!unseen.length) return;
    const newest = Math.max(...unseen.map((a) => a.at.getTime()));
    queries.setQueryData(['task-alerts-seen', _id], newest);
    AsyncStorage.setItem(storageKey, String(newest)).catch(() => {});
  }, [unseen, queries, storageKey, _id]);

  return { alerts, unseen, markSeen, now };
}
