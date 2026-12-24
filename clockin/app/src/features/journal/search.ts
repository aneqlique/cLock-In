import { formatDay, formatRange } from '@/lib/dates';
import { entryDate } from '@/lib/tasks';
import type { Category, Task } from '@/lib/types';

/** Matches title, category, notes, time (either format) and date ("10/27/2026" or "Oct 27"). */
export function matchesSearch(task: Task, category: Category, query: string): boolean {
  const q = query.trim().toLowerCase();
  const d = entryDate(task);
  return [
    task.taskTitle,
    task.description,
    task.category,
    category.name,
    task.timeRange,
    formatRange(task.timeRange, false),
    d && `${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()}`,
    d && `${formatDay(d)}, ${d.getFullYear()}`,
  ].some((text) => text?.toLowerCase().includes(q));
}
