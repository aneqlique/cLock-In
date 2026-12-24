import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { errorMessage } from '@/api';
import { Button, CircleButton, Icon } from '@/components/buttons';
import { toast } from '@/components/feedback';
import { HeaderPanel, Screen } from '@/components/Screen';
import { Tap } from '@/components/Tap';
import { Text } from '@/components/Text';
import { CategoryEditor } from '@/features/settings/CategoryEditor';
import { DeleteCategory } from '@/features/settings/DeleteCategory';
import { ReorderList } from '@/features/settings/ReorderList';
import { categoryIcon, MAX_CATEGORIES } from '@/lib/categories';
import type { Category } from '@/lib/types';
import { useCategories, useTasks } from '@/state/data';
import { useSession } from '@/state/session';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

export default function CategoriesScreen() {
  const { tint, onTint } = useTheme();
  const router = useRouter();
  const { categories } = useCategories();
  const { updateUser } = useSession();
  const { data: tasks } = useTasks();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [moving, setMoving] = useState(false);

  const edit = (category: Category | null) => {
    setEditing(category);
    setOpen(true);
  };

  const move = async (from: number, to: number) => {
    const next = [...categories];
    next.splice(to, 0, ...next.splice(from, 1));
    setMoving(true);
    try {
      await updateUser({ categories: next });
    } catch (e) {
      toast(`Couldn't reorder. ${errorMessage(e)}`);
    } finally {
      setMoving(false);
    }
  };

  return (
    <>
      <Screen
        tabs={false}
        header={
          <HeaderPanel
            title="Categories"
            subtitle={`${categories.length}/${MAX_CATEGORIES}`}
            left={<CircleButton icon="arrow-back" label="Back" onPress={() => router.back()} />}
          />
        }
      >
        <Text variant="small" muted center style={{ paddingVertical: space.md }}>
          Tap to edit · drag the handle to reorder
        </Text>
        <ReorderList
          items={categories.map((category) => ({ key: category.key, label: category.name, category }))}
          disabled={moving}
          onMove={move}
          renderItem={({ category }) => {
            const n = tasks?.filter((t) => t.category === category.key).length;
            const count = n === undefined ? '' : `${n} ${n === 1 ? 'task' : 'tasks'}`;
            return (
              <Tap
                haptic
                scaleTo={0.98}
                disabled={moving}
                accessibilityLabel={`${category.name}, ${count}`}
                accessibilityHint="Edit"
                onPress={() => edit(category)}
                style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md, paddingLeft: space.lg }}
              >
                <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: tint(category.color), alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name={categoryIcon(category.icon)} size={21} color={onTint(category.color)} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text variant="subtitle" numberOfLines={1}>{category.name}</Text>
                  <Text variant="small" muted>{count}</Text>
                </View>
              </Tap>
            );
          }}
        />
        {categories.length < MAX_CATEGORIES && (
          <Button label="Add category" icon="add" disabled={moving} onPress={() => edit(null)} style={{ marginTop: space.md }} />
        )}
      </Screen>
      <CategoryEditor visible={open} onClose={() => setOpen(false)} existing={editing}>
        {editing && <DeleteCategory category={editing} onDeleted={() => setOpen(false)} />}
      </CategoryEditor>
    </>
  );
}
