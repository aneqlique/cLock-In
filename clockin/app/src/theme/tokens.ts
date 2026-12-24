/** cLock-In palette: cream, black and grey with muted category tints. */
export const palette = { cream: '#EAE6E0', ink: '#1B1B1B', black: '#111111', night: '#0F1011' };

/** Category tints; a category's `color` is an index into this list. */
export const tints = ['#8FA3B8', '#9DAF96', '#C4A092', '#C9B48A', '#A79BB8', '#8FB0AE', '#C49AA6', '#A8A67E'];
const tintText = ['#4E6378', '#55684E', '#8A5E4F', '#7C6838', '#625677', '#4A6E6B', '#85566A', '#66643C'];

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
  sand: '#C9B48A',
  sandSoft: '#F4ECDB', // the wide "add" pill
  onSand: palette.ink,
  sage: '#5B6E54', // status badges, success
  onSage: '#FFFFFF',
  line: '#DCD7CF',
  outline: '#B9B3AA',
  danger: '#B3261E',
  onDanger: '#FFFFFF',
  backdrop: '#00000066',
  tintText,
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
  sand: '#C9B48A',
  sandSoft: '#2B2721',
  onSand: palette.ink,
  sage: '#9DAF96',
  onSage: palette.black,
  line: '#2C2D30',
  outline: '#4A4B4F',
  danger: '#F2827A',
  onDanger: palette.black,
  backdrop: '#000000A6',
  tintText: tints,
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
