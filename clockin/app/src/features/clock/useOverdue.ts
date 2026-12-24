import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { overdueTasks, type ClockTask } from '@/lib/tasks';

/** Tasks whose time passed without being finished, minus the ones already asked about on this device. */
export function useOverdue(userId: string, tasks: ClockTask[], now: Date) {
  const key = `overdue_asked_${userId}`;
  const [asked, setAsked] = useState<string[] | null>(null);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(key)
      .then((saved) => active && setAsked(saved ? JSON.parse(saved) : []))
      .catch(() => active && setAsked([]));
    return () => {
      active = false;
    };
  }, [key]);

  const overdue = useMemo(() => (asked ? overdueTasks(tasks, now).filter((t) => !asked.includes(askKey(t))) : []), [asked, tasks, now]);

  const markAsked = useCallback(
    (list: ClockTask[]) =>
      setAsked((before) => {
        const next = [...new Set([...(before ?? []), ...list.map(askKey)])].slice(-200);
        AsyncStorage.setItem(key, JSON.stringify(next)).catch(() => {});
        return next;
      }),
    [key]
  );
  return { overdue, markAsked };
}

// Moving a task to a new time makes it worth asking again
const askKey = (t: ClockTask) => `${t.id}@${t.end.getTime()}`;
