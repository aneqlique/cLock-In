import { Image, type ImageContentFit } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { Icon } from '../buttons';

/** Photo that fills its box, with a quiet background while loading and an icon if it fails. */
export function Photo({ uri, style, fit = 'cover' }: { uri: string; style?: StyleProp<ViewStyle>; fit?: ImageContentFit }) {
  const { c } = useTheme();
  const [failedUri, setFailedUri] = useState<string | null>(null);
  return (
    <View style={[{ backgroundColor: c.panel, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }, style]}>
      {failedUri === uri ? (
        <Icon name="broken-image" size={30} color={c.textMuted} />
      ) : (
        <Image source={uri} contentFit={fit} transition={180} style={StyleSheet.absoluteFill} onError={() => setFailedUri(uri)} />
      )}
    </View>
  );
}
