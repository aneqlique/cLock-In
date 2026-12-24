import { addDays, dateKey } from './dates';
import { occursOn, seriesTimes } from './series';
import { rangeOn, type ClockTask } from './tasks';
import type { Series } from './types';

export type PlannedReminder = { title: string; minutesBefore: number; at: Date };

/**
 * Upcoming reminders: unfinished tasks, plus the next days of repeating tasks so
 * they still fire if the app isn't opened. iOS keeps at most 64, hence `limit`.
 */
export function planReminders(tasks: ClockTask[], series: Series[], now: Date, daysAhead = 14, limit = 60) {
  const out: PlannedReminder[] = [];
  const add = (title: string, end: Date, minutesBefore: number) => {
    const at = new Date(end.getTime() - minutesBefore * 60000);
    if (at > now) out.push({ title, minutesBefore, at });
  };

  for (const t of tasks) {
    if (t.raw.alarm?.enabled && !t.done) add(t.title, t.end, t.raw.alarm.minutesBefore);
  }
  // Days that already have their own task are covered above.
  const created = new Set(tasks.filter((t) => t.raw.series).map((t) => `${t.raw.series}|${dateKey(t.start)}`));
  for (const s of series) {
    const times = seriesTimes(s);
    if (!s.alarm?.enabled || !times) continue;
    for (let i = 1; i <= daysAhead; i++) {
      const day = addDays(now, i);
      if (!occursOn(s, day) || created.has(`${s._id}|${dateKey(day)}`)) continue;
      add(s.taskTitle, rangeOn(day, times.startMinute, times.startMinute + times.duration).end, s.alarm.minutesBefore);
    }
  }
  return out.sort((a, b) => a.at.getTime() - b.at.getTime()).slice(0, limit);
}
