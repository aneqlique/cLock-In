import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

export type ClockStyle = 'cute' | 'classic';

const KEY = 'clock_style';
let current: ClockStyle = 'cute';
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

AsyncStorage.getItem(KEY).then(
  (saved) => {
    if (saved === 'classic') {
      current = saved;
      emit();
    }
  },
  () => {}
);

export function setClockStyle(style: ClockStyle) {
  current = style;
  emit();
  AsyncStorage.setItem(KEY, style).catch(() => {});
}

/** Which clock the user picked in Settings → Appearance (saved on this device). */
export const useClockStyle = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current
  );
