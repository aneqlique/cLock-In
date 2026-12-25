import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

export type ClockStyle = 'cute' | 'classic';

const KEY = 'clock_style';
let current: ClockStyle = 'cute';
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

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

const VIEW_KEY = 'clock_view';
let character = false;

AsyncStorage.getItem(VIEW_KEY).then(
  (saved) => {
    if (saved === 'character') {
      character = true;
      emit();
    }
  },
  () => {}
);

export function setShowCharacter(show: boolean) {
  character = show;
  emit();
  AsyncStorage.setItem(VIEW_KEY, show ? 'character' : 'clock').catch(() => {});
}

/** Which clock the user picked in Settings → Appearance (saved on this device). */
export const useClockStyle = () => useSyncExternalStore(subscribe, () => current);

/** Whether the Clock page shows the character in place of the clock (saved on this device). */
export const useShowCharacter = () => useSyncExternalStore(subscribe, () => character);
