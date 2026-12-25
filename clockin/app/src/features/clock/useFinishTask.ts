import { useCallback } from 'react';
import { api, errorMessage } from '@/api';
import { toast } from '@/components/feedback';
import type { ClockTask } from '@/lib/tasks';
import type { Task } from '@/lib/types';
import { usePatchTask, useRefreshTasks } from '@/state/data';

/**
 * Marks a task done, or not done again. It shows right away and is undone if saving fails.
 * `at` is when it was finished, if not now. Resolves the saved task, or null after a message.
 */
export function useFinishTask() {
  const patchTask = usePatchTask();
  const refresh = useRefreshTasks();
  return useCallback(
    async (task: ClockTask, at?: Date): Promise<Task | null> => {
      const change = task.done
        ? ({ status: 'pending' } as const)
        : ({ status: 'completed', completedAt: (at ?? new Date()).toISOString() } as const);
      patchTask(task.id, change);
      try {
        const updated = await api.updateTask(task.id, change);
        refresh().catch(() => {});
        return updated;
      } catch (e) {
        patchTask(task.id, { status: task.raw.status, completedAt: task.raw.completedAt });
        toast(`Couldn't update the task. ${errorMessage(e)}`);
        return null;
      }
    },
    [patchTask, refresh]
  );
}
