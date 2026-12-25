import type { ComponentProps } from 'react';
import type MaterialIcons from '@expo/vector-icons/MaterialIcons';
import type { Category, Post } from './types';

export type IconName = ComponentProps<typeof MaterialIcons>['name'];

export const MAX_CATEGORIES = 12;
export const MAX_CATEGORY_NAME = 20;
export const TINT_COUNT = 3;

/** Icons a category can use, keyed by the value stored on the backend. */
export const CATEGORY_ICONS: Record<string, IconName> = {
  school: 'school',
  work: 'work',
  spa: 'spa',
  home: 'home',
  fitness: 'fitness-center',
  book: 'menu-book',
  code: 'code',
  brush: 'brush',
  music: 'music-note',
  food: 'restaurant',
  cart: 'shopping-cart',
  people: 'people',
  heart: 'favorite',
  travel: 'flight',
  game: 'sports-esports',
  sleep: 'bedtime',
};

export const categoryIcon = (icon: string): IconName => CATEGORY_ICONS[icon] ?? 'label';

export const DEFAULT_CATEGORIES: Category[] = [
  { key: 'school', name: 'School', color: 0, icon: 'school' },
  { key: 'work', name: 'Work', color: 1, icon: 'work' },
  { key: 'self', name: 'Self', color: 2, icon: 'spa' },
  { key: 'house', name: 'House', color: 0, icon: 'home' },
];

/** Categories to pick from, one per icon. Each has its own outfit, found by `key`. */
export const READY_MADE: Category[] = [
  ...DEFAULT_CATEGORIES,
  { key: 'gym', name: 'Gym', color: 1, icon: 'fitness' },
  { key: 'reading', name: 'Reading', color: 0, icon: 'book' },
  { key: 'coding', name: 'Coding', color: 1, icon: 'code' },
  { key: 'art', name: 'Art', color: 2, icon: 'brush' },
  { key: 'music', name: 'Music', color: 0, icon: 'music' },
  { key: 'food', name: 'Food', color: 2, icon: 'food' },
  { key: 'errands', name: 'Errands', color: 0, icon: 'cart' },
  { key: 'friends', name: 'Friends', color: 2, icon: 'people' },
  { key: 'family', name: 'Family', color: 0, icon: 'heart' },
  { key: 'travel', name: 'Travel', color: 1, icon: 'travel' },
  { key: 'gaming', name: 'Gaming', color: 2, icon: 'game' },
  { key: 'sleep', name: 'Sleep', color: 1, icon: 'sleep' },
];

/** Stand-in for a key that isn't in the user's list: a tidy name and a stable tint. */
export function fallbackCategory(key: string): Category {
  const first = key.trim().split('-')[0];
  const sum = [...key.trim()].reduce((n, ch) => n + ch.charCodeAt(0), 0);
  return {
    key,
    name: first ? first[0].toUpperCase() + first.slice(1) : 'Other',
    color: sum % TINT_COUNT,
    icon: 'label',
  };
}

export const findCategory = (list: Category[], key: string): Category =>
  list.find((c) => c.key === key) ?? fallbackCategory(key);

/** Posts by others carry a snapshot of the author's category. */
export function postCategory(post: Pick<Post, 'category' | 'categoryLabel' | 'categoryColor' | 'categoryIcon'>): Category {
  const fallback = fallbackCategory(post.category);
  if (!post.categoryLabel) return fallback;
  return {
    key: post.category,
    name: post.categoryLabel,
    color: post.categoryColor ?? fallback.color,
    icon: post.categoryIcon || 'label',
  };
}

export function newCategoryKey(name: string): string {
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 24) || 'cat';
  return `${slug}-${Math.random().toString(36).slice(2, 6)}`;
}

/** An error message, or null when the name is fine. */
export function validateCategoryName(list: Category[], name: string, exceptKey?: string): string | null {
  const n = name.trim();
  if (!n) return 'Give the category a name.';
  if (n.length > MAX_CATEGORY_NAME) return `Keep it under ${MAX_CATEGORY_NAME} characters.`;
  if (list.some((c) => c.key !== exceptKey && c.name.toLowerCase() === n.toLowerCase())) {
    return 'You already have a category with that name.';
  }
  return null;
}
