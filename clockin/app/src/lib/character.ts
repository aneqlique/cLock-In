import { isActiveAt, isOnClock, type ClockTask } from './tasks';
import type { Category, CharacterKind, Status } from './types';

/** Every ready-made category has its own outfit, and what to call it while you wear it. */
const CATEGORY_OUTFITS = {
  school: { name: 'School', doing: 'Studying' },
  work: { name: 'Work', doing: 'Working' },
  self: { name: 'Self', doing: 'Taking care of me' },
  house: { name: 'House', doing: 'Doing chores' },
  gym: { name: 'Gym', doing: 'Working out' },
  reading: { name: 'Reading', doing: 'Reading' },
  coding: { name: 'Coding', doing: 'Coding' },
  art: { name: 'Art', doing: 'Making art' },
  music: { name: 'Music', doing: 'Making music' },
  food: { name: 'Food', doing: 'Cooking and eating' },
  errands: { name: 'Errands', doing: 'Running errands' },
  friends: { name: 'Friends', doing: 'With friends' },
  family: { name: 'Family', doing: 'With family' },
  travel: { name: 'Travel', doing: 'Traveling' },
  gaming: { name: 'Gaming', doing: 'Gaming' },
  sleep: { name: 'Sleep', doing: 'Sleeping' },
} as const;

type CategoryOutfit = keyof typeof CATEGORY_OUTFITS;
export type Outfit = Exclude<CategoryOutfit, 'sleep'> | 'free' | 'night' | 'party';
export type Look = { kind: CharacterKind; outfit: Outfit; label: string };

const hasOutfit = (key: string): key is CategoryOutfit => Object.hasOwn(CATEGORY_OUTFITS, key);

/** The outfit for a category. The ones people make themselves share the Free time look. */
export const outfitFor = (key: string): Outfit => (!hasOutfit(key) ? 'free' : key === 'sleep' ? 'night' : key);

/** What the character wears, and a few words about it. */
export function lookOf({ character: kind = 'boy', category, night, allDone }: Status): Look {
  if (category) {
    const own = hasOutfit(category.key) ? CATEGORY_OUTFITS[category.key] : null;
    // A renamed category goes by its new name
    return { kind, outfit: outfitFor(category.key), label: own && (!category.name || category.name === own.name) ? own.doing : category.name || 'Busy' };
  }
  if (night) return { kind, outfit: 'night', label: 'Winding down' };
  if (allDone) return { kind, outfit: 'party', label: 'All done for today' };
  return { kind, outfit: 'free', label: 'Free time' };
}

/** Your own status at a moment, worked out the same way as the backend does for friends. */
export function statusAt(tasks: ClockTask[], now: Date, byKey: (key: string) => Category, character?: CharacterKind): Status {
  const today = tasks.filter((t) => isOnClock(t, now));
  const current = today.find((t) => isActiveAt(t, now));
  const hour = now.getHours();
  return {
    character,
    category: current ? { key: current.category, name: byKey(current.category).name } : null,
    night: hour >= 21 || hour < 6,
    allDone: today.length > 0 && today.every((t) => t.done),
  };
}
