import { postCategory } from '@/lib/categories';
import { formatDay, formatDuration, formatRange, parseRange } from '@/lib/dates';
import { entryDate, type ClockTask } from '@/lib/tasks';
import type { Category, Post, Task } from '@/lib/types';

/** `start` in minutes since midnight, `minutes` how long it took */
type Item = { title: string; category: Category; start: number; minutes: number; time: string };

/** What goes on a picture: finished tasks, or a day on the clock. */
export type CardInfo =
  | { kind: 'tasks'; items: Item[]; caption?: string; when: string; day: string; time?: string; place?: string; photos: string[] }
  | { kind: 'day'; tasks: ClockTask[]; when: string };

type ByKey = (key: string) => Category;
const timing = (range: string, use24h: boolean) => {
  const [start, end] = parseRange(range) ?? [0, 0];
  return { start, minutes: (end - start + 1440) % 1440, time: formatRange(range, use24h) };
};
const join = (...parts: (string | null | undefined)[]) => parts.filter(Boolean).join(' · ');

export function cardFromTask(task: Task, byKey: ByKey, use24h: boolean): CardInfo {
  const date = entryDate(task);
  return {
    kind: 'tasks',
    items: [{ title: task.taskTitle, category: byKey(task.category), ...timing(task.timeRange, use24h) }],
    day: date ? formatDay(date) : '',
    time: formatRange(task.timeRange, use24h),
    when: join(date && formatDay(date), formatRange(task.timeRange, use24h)),
    place: task.place ?? undefined,
    photos: task.images ?? [],
  };
}

/** One of your own posts. */
export function cardFromPost(post: Post, byKey: ByKey, use24h: boolean): CardInfo {
  const tasks = post.tasks ?? [];
  const day = formatDay(new Date(post.createdAt));
  const item = (t: Pick<Post, 'taskTitle' | 'category' | 'categoryLabel' | 'categoryColor' | 'categoryIcon' | 'timeRange'>) => ({
    title: t.taskTitle,
    category: t.category ? byKey(t.category) : postCategory(t),
    ...timing(t.timeRange, use24h),
  });
  return {
    kind: 'tasks',
    items: tasks.length ? tasks.map(item) : [item(post)],
    caption: tasks.length ? post.description : undefined,
    when: tasks.length ? day : join(day, formatRange(post.timeRange, use24h)),
    day,
    time: tasks.length ? undefined : formatRange(post.timeRange, use24h),
    place: post.place,
    photos: post.images ?? [],
  };
}

export const cardFromDay = (tasks: ClockTask[], now: Date): CardInfo => ({ kind: 'day', tasks, when: formatDay(now) });

const total = (list: { minutes: number }[]) => list.reduce((sum, t) => sum + t.minutes, 0);
const length = (minutes: number) => (minutes ? formatDuration(minutes) : '');

export type Fact = [label: string, value: string];

const MAX_ROWS = 4;

/** The words of a picture in three groups: what, how long or when, and the day. A day never names its tasks. */
export function factsOf(card: CardInfo): Fact[][] {
  if (card.kind === 'day') {
    const planned = card.tasks.reduce((sum, t) => sum + t.duration, 0);
    return [[['Done', `${card.tasks.filter((t) => t.done).length} of ${card.tasks.length}`]], planned ? [['Planned', length(planned)]] : [], [['Day', card.when]]];
  }
  const { items, time, day, place } = card;
  const shown = items.slice(0, items.length > MAX_ROWS ? MAX_ROWS - 1 : MAX_ROWS);
  const rest = items.slice(shown.length);
  const what = shown.map((t): Fact => [t.title, length(t.minutes)]);
  if (rest.length) what.push([`${rest.length} more`, length(total(rest))]);
  const when: Fact[] = time ? [['Time', time]] : items.length > 1 ? [['Total', length(total(items))]] : [];
  if (place) when.push(['Place', place]);
  return [what, when, day ? [['Day', day]] : []];
}

/** A stretch of the day, for the ring. `faint` ones aren't done yet. */
export type Slice = { start: number; minutes: number; faint?: boolean };
export type Line = { slices: Slice[]; title: string; detail: string };

export const slicesOf = (card: CardInfo): Slice[] =>
  card.kind === 'day' ? card.tasks.map((t) => ({ start: t.startMinute, minutes: t.duration, faint: !t.done })) : card.items;

/** One line per task, and what's under them. A day never names its tasks. */
export function linesOf(card: CardInfo): { lines: Line[]; under: string } {
  if (card.kind === 'day') {
    const slices = slicesOf(card);
    const done = slices.filter((s) => !s.faint);
    const lines = [{ slices: done, title: `${done.length} done`, detail: length(total(done)) }];
    if (done.length < slices.length) lines.push({ slices: slices.filter((s) => s.faint).map((s) => ({ ...s, faint: false })), title: `${slices.length - done.length} to go`, detail: length(total(slices) - total(done)) });
    return { lines, under: card.when };
  }
  const { items, day, place } = card;
  const shown = items.slice(0, items.length > MAX_ROWS ? MAX_ROWS - 1 : MAX_ROWS);
  const rest = items.slice(shown.length);
  const lines = shown.map((t): Line => ({ slices: [t], title: t.title, detail: join(length(t.minutes), t.time) }));
  if (rest.length) lines.push({ slices: rest, title: `${rest.length} more`, detail: length(total(rest)) });
  return { lines, under: join(day, place) };
}

/** The same picture said in one big number. */
export function headline(card: CardInfo): { big: string; title: string; small: string } {
  if (card.kind === 'day') {
    const done = card.tasks.filter((t) => t.done).length;
    return { big: `${done}/${card.tasks.length}`, title: 'done today', small: card.when };
  }
  return {
    big: length(total(card.items)) || 'Done',
    title: card.items.map((t) => t.title).join(', '),
    small: join(card.when, card.place),
  };
}
