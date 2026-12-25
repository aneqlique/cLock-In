/** cLock-In palette: white, beige and black, with brown, dark green and olive as the only colors. */
export const palette = { cream: '#EAE6E0', ink: '#1B1B1B', black: '#111111', night: '#0F1011' };

const brown = '#432B1D';
const green = '#354024';
const olive = '#889063';

/** What each category color is called. A category's `color` is an index into these. */
export const TINT_NAMES = ['Brown', 'Dark green', 'Olive'];

type Tint = { fill: string; on: string };
/** The three colors on light surfaces. `on` is readable on top of `fill`. */
const lightTints: Tint[] = [{ fill: brown, on: '#FBFAF8' }, { fill: green, on: '#FBFAF8' }, { fill: olive, on: palette.ink }];
/** The same three, lifted, because brown and dark green disappear on black. */
const darkTints: Tint[] = [{ fill: '#AD8A74', on: palette.ink }, { fill: '#768A58', on: palette.ink }, { fill: '#B9C092', on: palette.ink }];

/** The color for a category on a light or dark surface. Older accounts can hold an index past the three. */
export const tintOn = (dark: boolean, index: number): Tint => (dark ? darkTints : lightTints)[Math.abs(index) % TINT_NAMES.length];

export const lightColors = {
  bg: '#FBFAF8', // the screen behind the panels
  panel: palette.cream, // big rounded panels
  panelSoft: '#F3F0EB', // quieter panels and cards
  circle: '#FFFFFF', // circle buttons and inputs on a panel
  text: palette.ink,
  textMuted: '#5C5D60',
  accent: palette.black, // solid accent: active tab, "right now" card, primary button
  onAccent: palette.cream,
  onAccentMuted: '#EAE6E099',
  sand: olive, // highlights: add buttons, progress, selected chips
  sandSoft: '#F1EBE0', // the wide "add" pill
  onSand: palette.ink,
  sage: green, // status badges, success
  onSage: '#FFFFFF',
  line: '#DCD7CF',
  outline: '#B9B3AA',
  liked: '#66703F', // a post you like: the olive, dark enough for text
  danger: '#B3261E',
  onDanger: '#FFFFFF',
  backdrop: '#00000066',
  tintText: [brown, green, '#5E6642'],
};

export type Colors = typeof lightColors;

export const darkColors: Colors = {
  bg: palette.night,
  panel: '#1A1B1D',
  panelSoft: '#202124',
  circle: '#2A2B2E',
  text: palette.cream,
  textMuted: '#A9AAAD',
  accent: palette.cream,
  onAccent: palette.black,
  onAccentMuted: '#11111199',
  sand: '#A9B183',
  sandSoft: '#2B2721',
  onSand: palette.ink,
  sage: '#A9B183',
  onSage: palette.black,
  line: '#2C2D30',
  outline: '#4A4B4F',
  liked: '#B9C092',
  danger: '#F2827A',
  onDanger: palette.black,
  backdrop: '#000000A6',
  tintText: darkTints.map((t) => t.fill),
};

/** Gap between stacked panels is `space.xs`; panels pad with `space.lg` or `space.xl`. */
export const space = { xs: 6, sm: 8, md: 12, lg: 16, xl: 22, xxl: 32 };
export const radius = { sm: 14, md: 22, lg: 32, xl: 40, full: 999 };

export const fonts = {
  regular: 'Fustat_400Regular',
  medium: 'Fustat_500Medium',
  semibold: 'Fustat_600SemiBold',
  bold: 'Fustat_700Bold',
  extrabold: 'Fustat_800ExtraBold',
};
