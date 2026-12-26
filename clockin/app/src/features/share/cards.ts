import { postCategory } from '@/lib/categories';
import { formatDay, formatDuration, formatRange, parseRange } from '@/lib/dates';
import { entryDate, type ClockTask } from '@/lib/tasks';
import type { Category, Post, Task } from '@/lib/types';

type Item = { title: string; category: Category; /** How long it took */ minutes: number };

/** What goes on a picture: finished tasks, or a day on the clock. */
export type CardInfo =
  | { kind: 'tasks'; items: Item[]; caption?: string; when: string; day: string; time?: string; place?: string; photos: string[] }
  | { kind: 'day'; tasks: ClockTask[]; when: string };

type ByKey = (key: string) => Category;
const lasted = (range: string) => {
  const [start, end] = parseRange(range) ?? [0, 0];
  return (end - start + 1440) % 1440;
};
const join = (...parts: (string | null | undefined)[]) => parts.filter(Boolean).join(' · ');

export function cardFromTask(task: Task, byKey: ByKey, use24h: boolean): CardInfo {
  const date = entryDate(task);
  return {
    kind: 'tasks',
    items: [{ title: task.taskTitle, category: byKey(task.category), minutes: lasted(task.timeRange) }],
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
    minutes: lasted(t.timeRange),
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

export type Fact = [label: string, value: string];

const MAX_ROWS = 4;
const total = (list: { minutes: number }[]) => list.reduce((sum, t) => sum + t.minutes, 0);
const length = (minutes: number) => (minutes ? formatDuration(minutes) : '');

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

/** The same picture said in one big number. */
export function headline(card: CardInfo): { big: string; title: string; small: string } {
  if (card.kind === 'day') {
    const done = card.tasks.filter((t) => t.done).length;
    return { big: `${done}/${card.tasks.length}`, title: 'done today', small: card.when };
  }
  return {
    big: length(total(card.items)) || 'Done',
    title: card.items.map((t) => t.title).join(', '),
    small: [card.when, card.place].filter(Boolean).join(' · '),
  };
}
