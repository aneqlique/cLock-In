import { useIsFocused } from 'expo-router';
import { useEffect, useEffectEvent } from 'react';

const listeners = new Set<() => void>();

/** Call when the tab that's already open is tapped again. */
export const reselectTab = () => listeners.forEach((l) => l());

const SCROLL_TIME = 400;

/** When this page's tab is tapped while you're on it: back to the top, then refresh. */
export function useTabReselect(toTop: () => void, refresh?: () => void) {
  const focused = useIsFocused();
  const scroll = useEffectEvent(toTop);
  const reload = useEffectEvent(() => refresh?.());
  useEffect(() => {
    if (!focused) return;
    let timer: ReturnType<typeof setTimeout>;
    const listener = () => {
      scroll();
      clearTimeout(timer);
      // The spinner would stop the scrolling halfway
      timer = setTimeout(() => reload(), SCROLL_TIME);
    };
    listeners.add(listener);
    return () => {
      clearTimeout(timer);
      listeners.delete(listener);
    };
  }, [focused]);
}
