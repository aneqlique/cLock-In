import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { planReminders } from './reminders';
import type { ClockTask } from './tasks';
import type { NotificationSettings, Series } from './types';

const CHANNEL = 'task_reminders';

// Show reminders while the app is open too.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

/** Asks for permission (the system prompts only once). False means notifications are off. */
export async function requestReminderPermission(): Promise<boolean> {
  try {
    if (Platform.OS === 'android') await ensureChannel();
    return (await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true } })).granted;
  } catch {
    return false;
  }
}

/** True when the system prompt hasn't been answered yet. */
export const canAskForReminders = () =>
  Notifications.getPermissionsAsync().then((p) => !p.granted && p.canAskAgain, () => false);

const ensureChannel = () =>
  Notifications.setNotificationChannelAsync(CHANNEL, {
    name: 'Task reminders',
    importance: Notifications.AndroidImportance.HIGH,
  });

// One job at a time, so overlapping refreshes can't mix their reminders.
let queue: Promise<void> = Promise.resolve();
const enqueue = (job: () => Promise<void>) =>
  (queue = queue.then(job).catch((e) => console.warn('Reminders failed', e)));

export const cancelReminders = () => enqueue(() => Notifications.cancelAllScheduledNotificationsAsync());

/** Replaces every scheduled reminder with the current set. */
export const syncReminders = (tasks: ClockTask[], series: Series[], settings?: NotificationSettings) =>
  enqueue(async () => {
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (settings?.enabled === false || settings?.taskReminders === false) return;
    const planned = planReminders(tasks, series, new Date());
    if (!planned.length || !(await Notifications.getPermissionsAsync()).granted) return;
    if (Platform.OS === 'android') await ensureChannel();
    for (const r of planned) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: r.minutesBefore ? r.title : `Did you finish "${r.title}"?`,
          body: r.minutesBefore ? `${r.minutesBefore === 60 ? '1 hour' : `${r.minutesBefore} minutes`} left on the clock` : 'Its time is up. Tap to mark it done.',
          sound: 'default',
        },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: r.at, channelId: CHANNEL },
      });
    }
  });
