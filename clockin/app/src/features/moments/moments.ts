import { useQuery } from '@tanstack/react-query';
import { api } from '@/api';
import { dateKey } from '@/lib/dates';
import { isActiveAt } from '@/lib/tasks';
import { useClockTasks, useNow } from '@/state/data';
import { useSession } from '@/state/session';

/** You first, then friends with the newest moment first. */
export function useMoments() {
  const { user } = useSession();
  const today = dateKey(useNow());
  return useQuery({ queryKey: ['moments', today], queryFn: () => api.moments(today), enabled: !!user, refetchInterval: 60_000 });
}

/** The task that's going on right now. */
export function useCurrentTask() {
  const { clockTasks } = useClockTasks();
  const now = useNow();
  return clockTasks.find((t) => isActiveAt(t, now)) ?? null;
}
