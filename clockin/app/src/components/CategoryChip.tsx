import { View } from 'react-native';
import { categoryIcon } from '@/lib/categories';
import type { Category } from '@/lib/types';
import { useTheme } from '@/theme/ThemeProvider';
import { Icon } from './buttons';
import { Text } from './Text';

/** Small pill showing a category in its tint. Get one with `useCategories().byKey(key)`. */
export function CategoryChip({ category }: { category: Category }) {
  const { tint, tintText } = useTheme();
  const fg = tintText(category.color);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', flexShrink: 1, gap: 4, borderRadius: 99, paddingHorizontal: 9, paddingVertical: 4, backgroundColor: `${tint(category.color)}38` }}>
      <Icon name={categoryIcon(category.icon)} size={12} color={fg} />
      <Text variant="tiny" color={fg} numberOfLines={1} style={{ flexShrink: 1 }}>{category.name}</Text>
    </View>
  );
}
