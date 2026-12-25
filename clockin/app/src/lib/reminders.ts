import { addDays, dateKey } from './dates';
import { occursOn, seriesTimes } from './series';
import { overdueTasks, rangeOn, type ClockTask } from './tasks';
import type { Series } from './types';

/** `minutesBefore` 0 is the check-in when a task's time is over. */
export type PlannedReminder = { title: string; minutesBefore: number; at: Date };

/**
 * Upcoming reminders, and a check-in when each task ends: unfinished tasks, plus the next days of repeating tasks so
 * they still fire if the app isn't opened. iOS keeps at most 64, hence `limit`.
 */
export function planReminders(tasks: ClockTask[], series: Series[], now: Date, daysAhead = 14, limit = 60) {
  const out: PlannedReminder[] = [];
  const add = (title: string, end: Date, minutesBefore: number) => {
    const at = new Date(end.getTime() - minutesBefore * 60000);
    if (at > now) out.push({ title, minutesBefore, at });
  };

  for (const t of tasks) {
    if (t.done) continue;
    if (t.raw.alarm?.enabled) add(t.title, t.end, t.raw.alarm.minutesBefore);
    add(t.title, t.end, 0);
  }
  // Days that already have their own task are covered above.
  const created = new Set(tasks.filter((t) => t.raw.series).map((t) => `${t.raw.series}|${dateKey(t.start)}`));
  for (const s of series) {
    const times = seriesTimes(s);
    if (!times) continue;
    for (let i = 1; i <= daysAhead; i++) {
      const day = addDays(now, i);
      if (!occursOn(s, day) || created.has(`${s._id}|${dateKey(day)}`)) continue;
      const { end } = rangeOn(day, times.startMinute, times.startMinute + times.duration);
      if (s.alarm?.enabled) add(s.taskTitle, end, s.alarm.minutesBefore);
      add(s.taskTitle, end, 0);
    }
  }
  return out.sort((a, b) => a.at.getTime() - b.at.getTime()).slice(0, limit);
}

/** A reminder that has already gone off, for the notifications page. */
export type TaskAlert = { id: string; task: ClockTask; kind: 'ending' | 'ended'; at: Date };

/** Unfinished tasks whose reminder time has come or whose time is over, newest first. Each task is there once. */
export function taskAlerts(tasks: ClockTask[], now: Date): TaskAlert[] {
  const alert = (task: ClockTask, kind: TaskAlert['kind'], at: Date): TaskAlert => ({ id: `${kind}-${task.id}-${at.getTime()}`, task, kind, at });
  const ended = overdueTasks(tasks, now).map((t) => alert(t, 'ended', t.end));
  const ending = tasks.flatMap((t) => {
    if (t.done || t.end <= now || !t.raw.alarm?.enabled) return [];
    const at = new Date(t.end.getTime() - t.raw.alarm.minutesBefore * 60000);
    return at <= now ? [alert(t, 'ending', at)] : [];
  });
  return [...ended, ...ending].sort((a, b) => b.at.getTime() - a.at.getTime());
}
