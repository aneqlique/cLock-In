import { Image, type ImageContentFit } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { fitInside } from '@/lib/crop';
import { Icon } from '../buttons';
import { useRatios } from './ratios';

type Props = {
  uri: string;
  style?: StyleProp<ViewStyle>;
  fit?: ImageContentFit;
  /** Told the photo's shape, width divided by height, once it loads */
  learn?: (uri: string, ratio: number) => void;
};

/** Photo that fills its box, with a quiet background while loading and an icon if it fails. */
export function Photo({ uri, style, fit = 'cover', learn }: Props) {
  const { c } = useTheme();
  const [failedUri, setFailedUri] = useState<string | null>(null);
  return (
    <View style={[{ backgroundColor: c.panel, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }, style]}>
      {failedUri === uri ? (
        <Icon name="broken-image" size={30} color={c.textMuted} />
      ) : (
        <Image
          source={uri}
          contentFit={fit}
          transition={180}
          style={StyleSheet.absoluteFill}
          onLoad={({ source }) => source.height > 0 && learn?.(uri, source.width / source.height)}
          onError={() => setFailedUri(uri)}
        />
      )}
    </View>
  );
}

/** A photo in its own shape, as big as fits in `width` by `height`. */
export function WholePhoto({ uri, width, height, style }: { uri: string; width: number; height: number; style?: StyleProp<ViewStyle> }) {
  const { ratios: [ratio], learn } = useRatios([uri]);
  return <Photo uri={uri} learn={learn} style={[fitInside({ width, height }, ratio), style]} />;
}
