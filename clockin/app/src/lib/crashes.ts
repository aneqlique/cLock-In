import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { api } from '@/api';

const KEY = 'crash_waiting';

/** The app's version and the phone's system, to go with feedback and errors */
export const APP_INFO = `${Constants.expoConfig?.version ?? '?'} ${Platform.OS} ${Platform.Version}`;

/** Keeps an error until the next start, since the app may be about to close. */
export async function keepCrash(error: unknown) {
  const { message, stack } = error instanceof Error ? error : { message: String(error), stack: undefined };
  await AsyncStorage.setItem(KEY, JSON.stringify({ text: message.slice(0, 300), stack: stack?.slice(0, 4000), app: APP_INFO })).catch(() => {});
}

/** Sends the last error to our own server, without saying whose it was. */
async function sendKept() {
  const kept = await AsyncStorage.getItem(KEY);
  if (!kept) return;
  await api.sendCrash(JSON.parse(kept));
  await AsyncStorage.removeItem(KEY);
}

type Handler = (error: unknown, fatal?: boolean) => void;
type ErrorUtils = { getGlobalHandler: () => Handler; setGlobalHandler: (handler: Handler) => void };

/** Notices errors nothing else caught. Call once, at the start. */
export function watchCrashes() {
  if (__DEV__) return;
  sendKept().catch(() => {}); // stays for next time
  const { ErrorUtils: utils } = globalThis as unknown as { ErrorUtils?: ErrorUtils };
  if (!utils) return;
  const before = utils.getGlobalHandler();
  utils.setGlobalHandler((error, fatal) => {
    // The app closes after this, so it gets a moment to write
    const saved = Promise.race([keepCrash(error), new Promise((done) => setTimeout(done, 500))]);
    void saved.finally(() => before(error, fatal));
  });
}
