import { lookOf, statusAt, type Look } from '@/lib/character';
import { addDays, formatClock, formatDay, startOfDay } from '@/lib/dates';
import { isActiveAt, isOnClock, sortForClock, type ClockTask } from '@/lib/tasks';
import type { Category, CharacterKind, MomentPerson } from '@/lib/types';

export type TodoItem = { title: string; time: string; done: boolean; now: boolean };
export type TodoProps = { day: string; items: TodoItem[]; done: number; total: number };
// iOS can't store null in a widget's data, so empty text means "none"
/** `minute` places the hand on the 24-hour face; -1 leaves it out. */
/** `tinted` is a dark face for iOS home screens with tinted icons, which only keep light and dark. */
export type ClockFaces = { face: string; tinted: string };
export type ClockProps = ClockFaces & { minute: number };
export type MomentProps = { id: string; image: string; name: string; note: string; task: string; when: string };

export type CharacterProps = { image: string; label: string };

export const NO_CHARACTER: CharacterProps = { image: '', label: '' };
export const NO_TODO: TodoProps = { day: '', items: [], done: 0, total: 0 };
export const NO_CLOCK: ClockProps = { face: '', tinted: '', minute: -1 };
export const NO_MOMENT: MomentProps = { id: '', image: '', name: '', note: '', task: '', when: '' };

export type Entry<T> = { date: Date; props: T };

const MAX_ITEMS = 12;
const HAND_STEP = 30; // minutes; iOS keeps a copy of the picture for each step, so not too many

/** The to-do list now, and how it changes by itself: a task starting or ending, then a new day. */
export function todoTimeline(tasks: ClockTask[], now: Date, use24h: boolean): Entry<TodoProps>[] {
  const midnight = addDays(startOfDay(now), 1);
  const listAt = (date: Date): TodoProps => {
    const today = sortForClock(tasks.filter((t) => isOnClock(t, date)));
    // What's left comes first, so it shows even in the small size
    const ordered = [...today.filter((t) => !t.done), ...today.filter((t) => t.done)];
    return {
      day: formatDay(date),
      items: ordered.slice(0, MAX_ITEMS).map((t) => ({ title: t.title, time: formatClock(t.start, use24h), done: t.done, now: isActiveAt(t, date) })),
      done: today.filter((t) => t.done).length,
      total: today.length,
    };
  };
  const changes = tasks
    .filter((t) => !t.done)
    .flatMap((t) => [t.start, t.end])
    .filter((d) => d > now && d < midnight)
    .map((d) => d.getTime());
  const dates = [now, ...[...new Set(changes)].sort((a, b) => a - b).map((t) => new Date(t)), midnight];
  return dates.map((date) => ({ date, props: listAt(date) }));
}

/** The hand's positions for the next day. After midnight the face without tasks takes over. */
export function clockTimeline(today: ClockFaces, empty: ClockFaces, now: Date): Entry<ClockProps>[] {
  const midnight = addDays(startOfDay(now), 1);
  const first = new Date(now);
  first.setMinutes(Math.floor(now.getMinutes() / HAND_STEP) * HAND_STEP, 0, 0);
  const steps = 1440 / HAND_STEP;
  return Array.from({ length: steps + 1 }, (_, i) => {
    const date = new Date(first.getTime() + i * HAND_STEP * 60_000);
    return {
      date,
      props: { ...(date < midnight ? today : empty), minute: i === steps ? -1 : date.getHours() * 60 + date.getMinutes() },
    };
  });
}

/** What the character wears from now until tomorrow morning: it changes with tasks, at night and at midnight. */
export function characterTimeline(tasks: ClockTask[], now: Date, byKey: (key: string) => Category, kind?: CharacterKind): Entry<Look>[] {
  const today = startOfDay(now);
  const midnight = addDays(today, 1);
  const hour = (day: Date, h: number) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), h);
  const morning = hour(midnight, 6);
  const changes = [...tasks.flatMap((t) => [t.start, t.end]), hour(today, 6), hour(today, 21), midnight, morning]
    .filter((d) => d > now && d <= morning)
    .map((d) => d.getTime());
  const entries = [now, ...[...new Set(changes)].sort((a, b) => a - b).map((t) => new Date(t))]
    .map((date) => ({ date, props: lookOf(statusAt(tasks, date, byKey, kind)) }));
  return entries.filter(({ props }, i) => i === 0 || props.label !== entries[i - 1].props.label || props.outfit !== entries[i - 1].props.outfit);
}

/** The newest moment from a friend, not counting your own. */
export function latestMoment(people: MomentPerson[], me: string) {
  return people
    .filter((p) => p.user._id !== me && p.moments.length)
    .map((p) => ({ user: p.user, moment: p.moments[0] }))
    .sort((a, b) => b.moment.createdAt.localeCompare(a.moment.createdAt))[0] ?? null;
}
