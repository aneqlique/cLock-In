import AsyncStorage from '@react-native-async-storage/async-storage';
import * as BackgroundTask from 'expo-background-task';
import * as SecureStore from 'expo-secure-store';
import * as TaskManager from 'expo-task-manager';
import { api } from '@/api';
import { setToken } from '@/api/client';
import { DEFAULT_CATEGORIES, findCategory } from '@/lib/categories';
import { dateKey, formatClock } from '@/lib/dates';
import { toClockTask, type ClockTask } from '@/lib/tasks';
import type { User } from '@/lib/types';
import { TOKEN_KEY, USER_KEY } from '@/state/storage';
import { updateCharacter, updateDigital, updateMoment, updateTodo } from './update';

const NAME = 'refresh-widgets';

// Runs now and then while the app is closed; the phone decides when. Must be defined when the app loads.
TaskManager.defineTask(NAME, async () => {
  try {
    const [token, saved] = await Promise.all([SecureStore.getItemAsync(TOKEN_KEY), AsyncStorage.getItem(USER_KEY)]);
    if (!token || !saved) return BackgroundTask.BackgroundTaskResult.Success;
    setToken(token);
    const user: User = JSON.parse(saved);
    const today = dateKey(new Date());
    const [tasks, people] = await Promise.all([api.tasks(today), api.moments(today)]);
    // Logged out while loading
    if ((await SecureStore.getItemAsync(TOKEN_KEY)) !== token) return BackgroundTask.BackgroundTaskResult.Success;
    const use24h = user.timeFormat === '24h';
    const clockTasks = tasks.map(toClockTask).filter((t): t is ClockTask => t !== null);
    const categories = user.categories?.length ? user.categories : DEFAULT_CATEGORIES;
    updateTodo(clockTasks, use24h);
    updateDigital(clockTasks, use24h);
    await updateCharacter(clockTasks, (key) => findCategory(categories, key), user.character, { people, me: user._id, when: formatClock(new Date(), use24h) });
    await updateMoment(people, user._id, use24h);
    return BackgroundTask.BackgroundTaskResult.Success;
  } catch {
    return BackgroundTask.BackgroundTaskResult.Failed;
  }
});

export const startWidgetRefresh = () => BackgroundTask.registerTaskAsync(NAME, { minimumInterval: 30 }).catch(() => {});
