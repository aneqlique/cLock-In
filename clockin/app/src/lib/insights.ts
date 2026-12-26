import { addDays, isSameDay, weekStart } from './dates';
import type { ClockTask } from './tasks';

export type WeekInsights = {
  /** Planned minutes of the finished tasks */
  minutes: number;
  done: number;
  planned: number;
  /** Monday to Sunday */
  days: { date: Date; minutes: number; done: number }[];
  /** Most time first */
  categories: { key: string; minutes: number; done: number }[];
  /** Minutes the week before. For the current week, only up to the same moment. */
  before: number;
};

const minutesOf = (tasks: ClockTask[]) => tasks.reduce((sum, t) => sum + t.duration, 0);

/** The Monday-to-Sunday week `day` is in. A task counts on the day it was planned for. */
export function weekInsights(tasks: ClockTask[], day: Date, now: Date): WeekInsights {
  const start = weekStart(day);
  const end = addDays(start, 7);
  const week = tasks.filter((t) => t.start >= start && t.start < end);
  const done = week.filter((t) => t.done);

  const days = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(start, i);
    const list = done.filter((t) => isSameDay(t.start, date));
    return { date, minutes: minutesOf(list), done: list.length };
  });
  const categories = [...new Set(done.map((t) => t.category))]
    .map((key) => {
      const list = done.filter((t) => t.category === key);
      return { key, minutes: minutesOf(list), done: list.length };
    })
    .sort((a, b) => b.minutes - a.minutes || a.key.localeCompare(b.key));

  // Half a week against a whole one would always look like less
  const sameMoment = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7, now.getHours(), now.getMinutes());
  const current = now >= start && now < end;
  const before = minutesOf(
    tasks.filter((t) => t.done && t.start >= addDays(start, -7) && t.start < start && (!current || t.end <= sameMoment))
  );

  return { minutes: minutesOf(done), done: done.length, planned: week.length, days, categories, before };
}
