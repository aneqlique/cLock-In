import { useState } from 'react';
import { CategoryEditor } from '@/features/settings/CategoryEditor';
import { categoryIcon, MAX_CATEGORIES } from '@/lib/categories';
import { useCategories } from '@/state/data';
import { useTheme } from '@/theme/ThemeProvider';
import { Chip, ChipRow } from './buttons';

/** Row of category chips, ending in "New", which adds a category and selects it. */
export function CategoryPicker({ selected, onSelect }: { selected: string; onSelect: (key: string) => void }) {
  const { tint, onTint } = useTheme();
  const { categories } = useCategories();
  const [adding, setAdding] = useState(false);
  return (
    <>
      <ChipRow>
        {categories.map((cat) => (
          <Chip
            key={cat.key}
            label={cat.name}
            icon={categoryIcon(cat.icon)}
            color={tint(cat.color)}
            selectedTextColor={onTint(cat.color)}
            selected={cat.key === selected}
            onPress={() => onSelect(cat.key)}
          />
        ))}
        {categories.length < MAX_CATEGORIES && <Chip label="New" icon="add" onPress={() => setAdding(true)} />}
      </ChipRow>
      <CategoryEditor visible={adding} onClose={() => setAdding(false)} onSaved={(cat) => onSelect(cat.key)} />
    </>
  );
}
