import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';
import { api, ApiError } from '@/api';
import { DEFAULT_CATEGORIES, findCategory } from '@/lib/categories';
import { dateKey } from '@/lib/dates';
import { toClockTask, type ClockTask } from '@/lib/tasks';
import type { FeedScope, Task } from '@/lib/types';
import { useSession } from './session';

/** The current time, updated when the minute changes and when the app comes back. */
export function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      clearTimeout(timer);
      setNow(new Date());
      timer = setTimeout(tick, 60000 - (Date.now() % 60000) + 50);
    };
    timer = setTimeout(tick, 60000 - (Date.now() % 60000) + 50);
    const sub = AppState.addEventListener('change', (state) => state === 'active' && tick());
    return () => {
      clearTimeout(timer);
      sub.remove();
    };
  }, []);
  return now;
}

/**
 * All of the user's tasks. Fetching also creates today's repeating tasks, so
 * this refetches when the day changes. Previous data stays on screen meanwhile.
 */
export function useTasks() {
  const { user } = useSession();
  const today = dateKey(useNow());
  return useQuery({
    queryKey: ['tasks', today],
    queryFn: () => api.tasks(today),
    enabled: !!user,
    placeholderData: (previous: Task[] | undefined) => previous,
  });
}

/** Tasks placed on their days, for the clock and reminders. */
export function useClockTasks() {
  const query = useTasks();
  const clockTasks = useMemo(
    () => (query.data ?? []).map(toClockTask).filter((t): t is ClockTask => t !== null),
    [query.data]
  );
  return { ...query, clockTasks };
}

/** The rules behind repeating tasks. */
export function useSeries() {
  const { user } = useSession();
  return useQuery({ queryKey: ['series'], queryFn: api.series, enabled: !!user });
}

export function useFeed(scope: FeedScope) {
  const { user } = useSession();
  return useQuery({ queryKey: ['posts', 'feed', scope], queryFn: () => api.feed(scope), enabled: !!user });
}

/** One person's posts. */
export function usePosts(userId: string) {
  const { user } = useSession();
  return useQuery({ queryKey: ['posts', 'user', userId], queryFn: () => api.postsOf(userId), enabled: !!user });
}

/** Other people's posts you're tagged in, newest first. */
export function useTagged() {
  const { user } = useSession();
  const me = user?._id;
  return useQuery({
    queryKey: ['posts', 'tagged', me],
    // An older server ignores the question and answers with the whole feed
    queryFn: async () => (await api.tagged()).filter((p) => p.people?.some((person) => person._id === me)),
    enabled: !!me,
  });
}

/** One post as a list, so likes and comments update it like everywhere else. Empty when it's gone. */
export function usePost(id: string) {
  return useQuery({
    queryKey: ['posts', 'one', id],
    queryFn: () =>
      api.post(id).then((post) => [post], (e) => {
        if (e instanceof ApiError && e.status === 404) return [];
        throw e;
      }),
  });
}

/** Call after changing tasks, repeats or sharing. Resolves once fresh data has arrived. */
export function useRefreshTasks() {
  const queries = useQueryClient();
  return useCallback(async () => {
    queries.invalidateQueries({ queryKey: ['posts'] });
    await Promise.all([
      queries.invalidateQueries({ queryKey: ['tasks'] }),
      queries.invalidateQueries({ queryKey: ['series'] }),
    ]);
  }, [queries]);
}

/** Changes one task in the cache right away, for instant feedback. Refresh or undo afterwards. */
export function usePatchTask() {
  const queries = useQueryClient();
  return useCallback(
    (id: string, patch: Partial<Task> | null) =>
      queries.setQueriesData<Task[]>({ queryKey: ['tasks'] }, (list) =>
        patch ? list?.map((t) => (t._id === id ? { ...t, ...patch } : t)) : list?.filter((t) => t._id !== id)
      ),
    [queries]
  );
}

/** The user's categories and a lookup that never fails. */
export function useCategories() {
  const { user } = useSession();
  const categories = user?.categories?.length ? user.categories : DEFAULT_CATEGORIES;
  const byKey = useCallback((key: string) => findCategory(categories, key), [categories]);
  return { categories, byKey };
}
