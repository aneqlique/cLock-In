import { postCategory } from '@/lib/categories';
import { formatDay, formatRange } from '@/lib/dates';
import { entryDate, type ClockTask } from '@/lib/tasks';
import type { Category, Post, Task } from '@/lib/types';

type Item = { title: string; category: Category };

/** What goes on a picture: finished tasks, or a day on the clock. */
export type CardInfo =
  | { kind: 'tasks'; items: Item[]; caption?: string; when: string; place?: string; photos: string[] }
  | { kind: 'day'; tasks: ClockTask[]; when: string };

type ByKey = (key: string) => Category;
const join = (...parts: (string | null | undefined)[]) => parts.filter(Boolean).join(' · ');

export function cardFromTask(task: Task, byKey: ByKey, use24h: boolean): CardInfo {
  const date = entryDate(task);
  return {
    kind: 'tasks',
    items: [{ title: task.taskTitle, category: byKey(task.category) }],
    when: join(date && formatDay(date), formatRange(task.timeRange, use24h)),
    place: task.place ?? undefined,
    photos: task.images ?? [],
  };
}

/** One of your own posts. */
export function cardFromPost(post: Post, byKey: ByKey, use24h: boolean): CardInfo {
  const tasks = post.tasks ?? [];
  const day = formatDay(new Date(post.createdAt));
  const item = (t: Pick<Post, 'taskTitle' | 'category' | 'categoryLabel' | 'categoryColor' | 'categoryIcon'>) => ({
    title: t.taskTitle,
    category: t.category ? byKey(t.category) : postCategory(t),
  });
  return {
    kind: 'tasks',
    items: tasks.length ? tasks.map(item) : [item(post)],
    caption: tasks.length ? post.description : undefined,
    when: tasks.length ? day : join(day, formatRange(post.timeRange, use24h)),
    place: post.place,
    photos: post.images ?? [],
  };
}

export const cardFromDay = (tasks: ClockTask[], now: Date): CardInfo => ({ kind: 'day', tasks, when: formatDay(now) });
