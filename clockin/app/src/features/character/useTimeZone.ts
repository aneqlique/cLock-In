import { useEffect } from 'react';
import { api } from '@/api';
import { useNow } from '@/state/data';
import { useUser } from '@/state/session';

/** Tells the backend where you are, so friends see the task that's happening now. */
export function useTimeZone() {
  const { _id, timeZone } = useUser();
  useNow(); // looks again when the app comes back, e.g. after a flight
  const here = Intl.DateTimeFormat().resolvedOptions().timeZone;
  useEffect(() => {
    // Not through updateUser: nothing on screen depends on it. It tries again next time the app opens.
    if (here && here !== timeZone) api.updateUser(_id, { timeZone: here }).catch(() => {});
  }, [_id, here, timeZone]);
}
