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

/** Someone on the character widget. An empty `name` is you. */
export type Buddy = { name: string; label: string; image: string; link: string };
/** `page` goes up with each tap on the arrow. `when` is the time the friends were last checked. */
export type CharacterProps = { people: Buddy[]; page: number; when: string };

export type DigitalItem = TodoItem & { until: string };
/**
 * iPhones can't show the current time in a widget, only count up from a moment. So `zero` is the moment (in ms) to count
 * from, `before` the digits missing in front and `after` is AM or PM. A `zero` of 0 means there is no time to show.
 * `from` and `to` are when the current task runs, or 0.
 */
export type DigitalProps = { zero: number; before: string; after: string; day: string; items: DigitalItem[]; done: number; total: number; from: number; to: number };

export const NO_DIGITAL: DigitalProps = { zero: 0, before: '', after: '', day: '', items: [], done: 0, total: 0, from: 0, to: 0 };
export const NO_CHARACTER: CharacterProps = { people: [], page: 0, when: '' };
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

/** What a counter needs to read as the time of day. It shows "5:33", "15:33" or "9:05:33", so the rest goes before it. */
export function counterAt(date: Date, use24h: boolean): Pick<DigitalProps, 'zero' | 'before' | 'after'> {
  const hour = date.getHours();
  const shown = use24h ? hour : hour % 12 || 12;
  const zero = date.getTime() - ((shown * 60 + date.getMinutes()) * 60 + date.getSeconds()) * 1000 - date.getMilliseconds();
  const before = !use24h || hour >= 10 ? '' : hour > 0 ? '0' : date.getMinutes() < 10 ? '00:0' : '00:';
  return { zero, before, after: use24h ? '' : hour < 12 ? 'AM' : 'PM' };
}

const DIGITAL_DAYS = 14;
// When the counter needs a new start: hours that read differently, and after the clocks change at night
const RESTARTS = [0, 10, 60, 180, 600, 720, 780];

/** The digital clock for the next two weeks. The current task comes first, then what's next, what was missed and what's done. */
export function digitalTimeline(tasks: ClockTask[], now: Date, use24h: boolean): Entry<DigitalProps>[] {
  const today = startOfDay(now);
  const end = addDays(today, DIGITAL_DAYS);
  const rank = (t: ClockTask, date: Date) => (t.done ? 3 : isActiveAt(t, date) ? 0 : t.start > date ? 1 : 2);
  const at = (date: Date): DigitalProps => {
    const list = sortForClock(tasks.filter((t) => isOnClock(t, date))).sort((a, b) => rank(a, date) - rank(b, date));
    const current = list.find((t) => isActiveAt(t, date));
    return {
      ...counterAt(date, use24h),
      day: formatDay(date),
      items: list.slice(0, MAX_ITEMS).map((t) => ({
        title: t.title, time: formatClock(t.start, use24h), until: formatClock(t.end, use24h), done: t.done, now: t === current,
      })),
      done: list.filter((t) => t.done).length,
      total: list.length,
      from: current?.start.getTime() ?? 0,
      to: current?.end.getTime() ?? 0,
    };
  };
  const restarts = Array.from({ length: DIGITAL_DAYS }, (_, i) => addDays(today, i)).flatMap((d) =>
    RESTARTS.map((m) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, m))
  );
  const changes = [...restarts, ...tasks.filter((t) => !t.done).flatMap((t) => [t.start, t.end])]
    .filter((d) => d > now && d < end)
    .map((d) => d.getTime());
  const dates = [now, ...[...new Set(changes)].sort((a, b) => a - b).map((t) => new Date(t))];
  // Later the counter would read 13:00 and on, so it stops
  return [...dates.map((date) => ({ date, props: at(date) })), { date: end, props: NO_DIGITAL }];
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

const MAX_FRIENDS = 17; // with you, two full pages of the large size
/** From this many friends on, they come before you and the small size becomes a grid. */
const GRID_FROM = 4;

/** Friends who share what they're up to, the busy ones first. */
export function friendLooks(people: MomentPerson[], me: string) {
  const friends = people.flatMap(({ user, status }) =>
    status && user._id !== me ? [{ id: user._id, name: user.firstName || user.username, busy: !!status.category, look: lookOf(status) }] : []
  );
  return [...friends.filter((f) => f.busy), ...friends.filter((f) => !f.busy)].slice(0, MAX_FRIENDS);
}

const SHORTER: Record<string, string> = { 'Cooking and eating': 'Eating', 'Taking care of me': 'Self-care', 'All done for today': 'All done' };
/** Labels that fit under a small picture. */
export const shortLabel = (label: string) => SHORTER[label] ?? label;

/** With a few friends you come first. With enough for a grid, you're after them. */
export const inOrder = <T>(you: T, friends: T[]): T[] => (friends.length >= GRID_FROM ? [...friends, you] : [you, ...friends]);

/** The newest moment from a friend, not counting your own. */
export function latestMoment(people: MomentPerson[], me: string) {
  return people
    .filter((p) => p.user._id !== me && p.moments.length)
    .map((p) => ({ user: p.user, moment: p.moments[0] }))
    .sort((a, b) => b.moment.createdAt.localeCompare(a.moment.createdAt))[0] ?? null;
}
