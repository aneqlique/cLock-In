import type { ClockColor, ClockStyle } from '@/state/clockStyle';
import { palette, TINT_NAMES } from '@/theme/tokens';

/** Face colors: `ink` draws on the face, `track` sits behind the arcs. */
export type Skin = { face: string; ink: string; track: string; dark: boolean };

export const SKINS: Record<Exclude<ClockColor, 'task'>, Skin> = {
  beige: { face: '#E9E0D1', ink: palette.ink, track: '#FFFFFF99', dark: false },
  brown: { face: '#432B1D', ink: palette.cream, track: '#FFFFFF1F', dark: true },
  green: { face: '#354024', ink: palette.cream, track: '#FFFFFF1F', dark: true },
  olive: { face: '#889063', ink: palette.ink, track: '#FFFFFF8C', dark: false },
  black: { face: '#211E1B', ink: palette.cream, track: '#FFFFFF17', dark: true },
};
/** In the order of a category's `color` */
const BY_TINT = [SKINS.brown, SKINS.green, SKINS.olive];

/**
 * The clock's colors. Unless one was picked, it takes the color of the current task (`tint`),
 * and between tasks it follows the time of day.
 */
export function skinFor({ color, style = 'cute', tint, hour, allDone, dark = false }: {
  color: ClockColor; style?: ClockStyle; tint?: number; hour: number; allDone: boolean; dark?: boolean;
}): Skin {
  if (color !== 'task') return SKINS[color];
  if (tint !== undefined) return BY_TINT[Math.abs(tint) % TINT_NAMES.length];
  if (style === 'classic') return { face: dark ? palette.night : '#151515', ink: palette.cream, track: '#FFFFFF14', dark: true };
  if (allDone) return { face: '#C9CFB2', ink: palette.ink, track: '#FFFFFF80', dark: false }; // pleased: pale olive
  if (hour >= 21 || hour < 6) return SKINS.black; // asleep
  if (hour >= 18) return { face: '#D5C7B0', ink: palette.ink, track: '#FFFFFF73', dark: false }; // winding down: deeper beige
  return SKINS.beige; // awake
}
