import { useState } from 'react';
import { api, errorMessage } from '@/api';
import { Button } from '@/components/buttons';
import { confirm, toast } from '@/components/feedback';
import { Panel } from '@/components/Panel';
import { Sheet, SheetOption } from '@/components/Sheet';
import { Text } from '@/components/Text';
import { categoryIcon } from '@/lib/categories';
import type { Category, Series, Task } from '@/lib/types';
import { useCategories, useRefreshTasks, useSeries, useTasks } from '@/state/data';
import { useSession } from '@/state/session';

const plural = (n: number) => `${n} ${n === 1 ? 'task' : 'tasks'}`;

type Usage = { tasks: Task[]; rules: Series[]; count: number };

/** Delete button for the category editor. Moves the category's tasks elsewhere first. */
export function DeleteCategory({ category, onDeleted }: { category: Category; onDeleted: () => void }) {
  const { categories, byKey } = useCategories();
  const { updateUser } = useSession();
  const refresh = useRefreshTasks();
  const tasks = useTasks();
  const series = useSeries();
  const [busy, setBusy] = useState(false);
  const [usage, setUsage] = useState<Usage | null>(null);
  const [choosing, setChoosing] = useState(false);

  const remove = async (moveTo: string | null, { tasks: using, rules, count }: Usage) => {
    setBusy(true);
    try {
      if (moveTo) {
        // iOS can't close the editor while the chooser on top of it is still closing.
        await new Promise((done) => setTimeout(done, 400));
        for (const rule of rules) await api.updateSeries(rule._id, { category: moveTo });
        for (const task of using) await api.updateTask(task._id, { category: moveTo });
      }
      await updateUser({ categories: categories.filter((c) => c.key !== category.key) });
      onDeleted();
      toast(
        moveTo
          ? `Deleted "${category.name}" and moved ${plural(count)} to ${byKey(moveTo).name}`
          : `Deleted "${category.name}"`
      );
    } catch (e) {
      toast(`Couldn't delete the category. ${errorMessage(e)}`);
    } finally {
      setBusy(false);
      void refresh();
    }
  };

  const start = async () => {
    if (categories.length <= 1) {
      toast('You need at least one category.');
      return;
    }
    // Count from fresh data, so nothing is left behind in a deleted category.
    setBusy(true);
    const [t, s] = await Promise.all([tasks.refetch(), series.refetch()]);
    setBusy(false);
    if (t.isError || s.isError || !t.data || !s.data) {
      toast(`Couldn't delete the category. ${errorMessage(t.error ?? s.error)}`);
      return;
    }
    const using = t.data.filter((task) => task.category === category.key);
    const rules = s.data.filter((rule) => rule.category === category.key);
    // Repeating tasks that have no day of their own yet count too.
    const count = using.length + rules.filter((rule) => !using.some((task) => task.series === rule._id)).length;
    const found = { tasks: using, rules, count };
    if (count > 0) {
      setUsage(found);
      setChoosing(true);
      return;
    }
    const ok = await confirm({
      title: `Delete "${category.name}"?`,
      message: 'No tasks use this category.',
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (ok) await remove(null, found);
  };

  return (
    <>
      <Button label="Delete category" icon="delete-outline" variant="danger" loading={busy} onPress={start} />
      <Sheet visible={choosing} onClose={() => setChoosing(false)} title={`Delete "${category.name}"?`} size="fit">
        {usage && (
          <>
            <Panel>
              <Text center muted>
                {plural(usage.count)} {usage.count === 1 ? 'uses' : 'use'} this category. Move {usage.count === 1 ? 'it' : 'them'} to:
              </Text>
            </Panel>
            {categories
              .filter((c) => c.key !== category.key)
              .map((c) => (
                <SheetOption
                  key={c.key}
                  icon={categoryIcon(c.icon)}
                  label={c.name}
                  onPress={() => {
                    setChoosing(false);
                    void remove(c.key, usage);
                  }}
                />
              ))}
          </>
        )}
      </Sheet>
    </>
  );
}
