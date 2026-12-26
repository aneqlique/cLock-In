import { addDays, isSameDay, weekStart } from './dates';
import type { ClockTask } from './tasks';

type Totals = {
  /** Planned minutes of the finished tasks */
  minutes: number;
  done: number;
  planned: number;
  /** Most time first */
  categories: { key: string; minutes: number; done: number }[];
};

export type WeekInsights = Totals & {
  /** Monday to Sunday */
  days: (Totals & { date: Date })[];
  /** Minutes the week before. For the current week, only up to the same moment. */
  before: number;
};

const minutesOf = (tasks: ClockTask[]) => tasks.reduce((sum, t) => sum + t.duration, 0);

function totals(tasks: ClockTask[]): Totals {
  const done = tasks.filter((t) => t.done);
  const categories = [...new Set(done.map((t) => t.category))]
    .map((key) => {
      const list = done.filter((t) => t.category === key);
      return { key, minutes: minutesOf(list), done: list.length };
    })
    .sort((a, b) => b.minutes - a.minutes || a.key.localeCompare(b.key));
  return { minutes: minutesOf(done), done: done.length, planned: tasks.length, categories };
}

/** The Monday-to-Sunday week `day` is in. A task counts on the day it was planned for. */
export function weekInsights(tasks: ClockTask[], day: Date, now: Date): WeekInsights {
  const start = weekStart(day);
  const end = addDays(start, 7);
  const week = tasks.filter((t) => t.start >= start && t.start < end);
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(start, i);
    return { date, ...totals(week.filter((t) => isSameDay(t.start, date))) };
  });

  // Half a week against a whole one would always look like less
  const sameMoment = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7, now.getHours(), now.getMinutes());
  const current = now >= start && now < end;
  const before = minutesOf(
    tasks.filter((t) => t.done && t.start >= addDays(start, -7) && t.start < start && (!current || t.end <= sameMoment))
  );

  return { ...totals(week), days, before };
}
