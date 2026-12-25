import { Image } from 'expo-image';
import { View } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';
import { Text } from './Text';

/** Round profile picture with an initial as fallback. */
export function Avatar({ uri, name, size = 44, color }: { uri?: string; name: string; size?: number; color?: string }) {
  const { c } = useTheme();
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', backgroundColor: color ?? c.circle, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontFamily: fonts.extrabold, fontSize: size * 0.4, lineHeight: size * 0.5 }} maxFontSizeMultiplier={1}>
        {(name.trim()[0] ?? '?').toUpperCase()}
      </Text>
      {!!uri && <Image source={uri} style={{ position: 'absolute', width: size, height: size }} contentFit="cover" transition={150} accessible={false} />}
    </View>
  );
}
