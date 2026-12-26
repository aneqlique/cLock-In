import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Pedometer } from 'expo-sensors';
import { Platform } from 'react-native';
import { toast } from '@/components/feedback';
import { addDays, dateKey, startOfDay } from '@/lib/dates';
import { useNow } from './data';

const CHOICE = 'steps_choice';
const HISTORY = 'steps_history';
type Choice = 'ask' | 'on' | 'off' | 'unavailable';
type History = Record<string, number>;

/** Whether to count steps, saved on this device. Only iPhones keep a count that apps can read back. */
export function useStepsChoice() {
  const queries = useQueryClient();
  const { data: choice } = useQuery({
    queryKey: ['steps', 'choice'],
    queryFn: async (): Promise<Choice> => {
      if (Platform.OS !== 'ios' || !(await Pedometer.isAvailableAsync())) return 'unavailable';
      const saved = await AsyncStorage.getItem(CHOICE);
      return saved === 'on' || saved === 'off' ? saved : 'ask';
    },
    staleTime: Infinity,
    gcTime: Infinity,
  });
  const choose = async (on: boolean) => {
    if (on && !(await Pedometer.requestPermissionsAsync()).granted) {
      toast("Turn on Motion & Fitness for cLock-In in your phone's Settings to count steps.");
      return;
    }
    await AsyncStorage.setItem(CHOICE, on ? 'on' : 'off');
    queries.setQueryData(['steps', 'choice'], on ? 'on' : 'off');
  };
  return { choice, choose };
}

/** The phone only remembers a week, so what it says is kept here, on this device. */
async function readSteps(): Promise<History> {
  const history: History = JSON.parse((await AsyncStorage.getItem(HISTORY)) ?? '{}');
  const today = startOfDay(new Date());
  await Promise.all(
    [0, 1, 2, 3, 4, 5, 6].map(async (back) => {
      const day = addDays(today, -back);
      const { steps } = await Pedometer.getStepCountAsync(day, back ? addDays(day, 1) : new Date());
      history[dateKey(day)] = Math.max(steps, history[dateKey(day)] ?? 0);
    })
  );
  await AsyncStorage.setItem(HISTORY, JSON.stringify(history));
  return history;
}

/** Steps by day ("YYYY-MM-DD"), or undefined while they're off or not known yet. */
export function useSteps(): History | undefined {
  const { choice } = useStepsChoice();
  const today = dateKey(useNow());
  const { data } = useQuery({
    queryKey: ['steps', 'days', today],
    queryFn: readSteps,
    enabled: choice === 'on',
    refetchInterval: 60_000,
    placeholderData: (previous) => previous,
  });
  return choice === 'on' ? data : undefined;
}

export const formatSteps = (steps: number) => `${steps.toLocaleString('en-US')} ${steps === 1 ? 'step' : 'steps'}`;
