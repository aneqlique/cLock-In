import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useRef, useState } from 'react';

const NONE: ReadonlySet<string> = new Set();

/** Finished tasks the user hid from the clock, saved on this device per account. */
export function useHiddenTasks(userId: string) {
  const key = `hidden_${userId}`;
  const [hidden, setHidden] = useState<Set<string>>(new Set(NONE));
  const latest = useRef(hidden);

  useEffect(() => {
    let active = true;
    const apply = (ids: string[]) => {
      latest.current = new Set(ids);
      setHidden(latest.current);
    };
    AsyncStorage.getItem(key)
      .then((saved) => active && apply(saved ? JSON.parse(saved) : []))
      .catch(() => active && apply([]));
    return () => {
      active = false;
    };
  }, [key]);

  const save = useCallback(
    (next: Set<string>) => {
      latest.current = next;
      setHidden(next);
      AsyncStorage.setItem(key, JSON.stringify([...next])).catch(() => {});
    },
    [key]
  );

  const hide = useCallback((id: string) => save(new Set(latest.current).add(id)), [save]);
  const unhide = useCallback(
    (ids: string[]) => save(new Set([...latest.current].filter((id) => !ids.includes(id)))),
    [save]
  );
  return { hidden, hide, unhide };
}
