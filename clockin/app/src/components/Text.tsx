import { Text as RNText, type TextProps, type TextStyle } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';

const variants = {
  display: { fontFamily: fonts.extrabold, fontSize: 40, lineHeight: 46, letterSpacing: -1 },
  h1: { fontFamily: fonts.extrabold, fontSize: 28, lineHeight: 34, letterSpacing: -0.6 },
  title: { fontFamily: fonts.bold, fontSize: 21, lineHeight: 27, letterSpacing: -0.2 },
  subtitle: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 21 },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 21 },
  bodyStrong: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 21 },
  small: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18 },
  label: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 17 },
  tiny: { fontFamily: fonts.bold, fontSize: 11, lineHeight: 14 },
} satisfies Record<string, TextStyle>;

type Props = TextProps & { variant?: keyof typeof variants; color?: string; muted?: boolean; center?: boolean };

/** All text goes through here, so font and colors stay consistent. */
export function Text({ variant = 'body', color, muted, center, style, ...rest }: Props) {
  const { c } = useTheme();
  return (
    <RNText
      maxFontSizeMultiplier={1.4}
      {...rest}
      style={[variants[variant], { color: color ?? (muted ? c.textMuted : c.text) }, center && { textAlign: 'center' }, style]}
    />
  );
}
