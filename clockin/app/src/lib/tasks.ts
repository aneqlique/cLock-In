import { addDays, isSameDay, parseDateKey, parseRange, startOfDay } from './dates';
import type { Task } from './types';

export const ALARM_OPTIONS = [5, 10, 30, 60];

/** A task placed on its day. `end` is on the next day for overnight tasks. */
export type ClockTask = {
  id: string;
  raw: Task;
  title: string;
  category: string;
  start: Date;
  end: Date;
  /** Minutes since midnight */
  startMinute: number;
  duration: number;
  done: boolean;
  overnight: boolean;
};

const atMinute = (day: Date, minute: number) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, minute);

/** An end at or before the start means the task runs past midnight. */
export function rangeOn(day: Date, startMinute: number, endMinute: number): { start: Date; end: Date; duration: number } {
  const duration = (endMinute - startMinute + 1440) % 1440 || 1440;
  return { start: atMinute(day, startMinute), end: atMinute(day, startMinute + duration), duration };
}

export function toClockTask(task: Task): ClockTask | null {
  const range = parseRange(task.timeRange ?? '');
  if (!range) return null;
  const day = parseDateKey(task.date) ?? startOfDay(new Date(task.createdAt));
  const { start, end, duration } = rangeOn(day, range[0], range[1]);
  return {
    id: task._id,
    raw: task,
    title: task.taskTitle,
    category: (task.category || 'self').toLowerCase(),
    start,
    end,
    startMinute: range[0],
    duration,
    done: task.status === 'completed',
    overnight: !isSameDay(start, end),
  };
}

/** Unfinished tasks from today or yesterday whose time is over, oldest first. */
export const overdueTasks = (tasks: ClockTask[], now: Date) =>
  tasks
    .filter((t) => !t.done && t.end <= now && t.start >= addDays(now, -1))
    .sort((a, b) => a.end.getTime() - b.end.getTime());

export const MISSED_DAYS = 14;

/** Unfinished tasks from the days before today, newest first. Older ones than MISSED_DAYS are left in peace. */
export const missedTasks = (tasks: ClockTask[], now: Date) =>
  tasks
    .filter((t) => !t.done && t.end <= now && t.start < startOfDay(now) && t.start >= addDays(now, -MISSED_DAYS))
    .sort((a, b) => b.start.getTime() - a.start.getTime());

export const isActiveAt = (t: ClockTask, now: Date) => !t.done && now >= t.start && now < t.end;

/** Tasks leave the clock at midnight, except overnight ones, which stay until they end. */
export const isOnClock = (t: ClockTask, now: Date) => isSameDay(t.start, now) || (t.start < now && t.end > now);

export const coversMinute = (t: ClockTask, minute: number) => (minute - t.startMinute + 1440) % 1440 < t.duration;

/** Today's tasks by start time, with overnight ones last. */
export const sortForClock = (tasks: ClockTask[]) =>
  [...tasks].sort((a, b) => Number(a.overnight) - Number(b.overnight) || a.startMinute - b.startMinute);

/** The day a finished task belongs to in the Journal. */
export function entryDate(task: Task): Date | null {
  const d = new Date(task.completedAt ?? task.updatedAt);
  return Number.isNaN(d.getTime()) ? null : d;
}

/**
 * Why a new task can't go at this time, or null if it can.
 * Finished tasks only block their slot while they're still shown.
 */
export function findOverlap(start: Date, end: Date, tasks: ClockTask[], hiddenIds: Set<string>): string | null {
  const clashes = tasks.filter((t) => start < t.end && end > t.start);
  if (clashes.some((t) => !t.done)) return 'This time overlaps with an active task. Please pick a different time.';
  if (clashes.some((t) => !hiddenIds.has(t.id))) {
    return 'This time overlaps a finished task that is still shown. Hide that task first to reuse this slot.';
  }
  return null;
}

export { addDays };
