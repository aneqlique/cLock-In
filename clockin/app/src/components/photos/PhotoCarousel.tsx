import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { LinearTransition } from 'react-native-reanimated';
import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/tokens';
import { Text } from '../Text';
import { Photo } from './Photo';

type Props = {
  images: string[];
  width: number;
  height: number;
  onPress?: (index: number) => void;
  onDoublePress?: () => void;
  onPageChange?: (index: number) => void;
};

/** Swipeable photos with a "2/5" counter and dots. `width` is the space it fills. */
export function PhotoCarousel({ images, width, height, onPress, onDoublePress, onPageChange }: Props) {
  const { c } = useTheme();
  const [scrolledTo, setPage] = useState(0);
  const page = Math.min(scrolledTo, Math.max(images.length - 1, 0));
  if (!images.length) return null;
  const many = images.length > 1;

  return (
    <View style={{ width, gap: 10 }}>
      <View style={{ width, height, borderRadius: radius.md, borderCurve: 'continuous', overflow: 'hidden' }}>
        <ScrollView
          horizontal
          pagingEnabled
          scrollEnabled={many}
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={32}
          onScroll={(e) => {
            const next = Math.round(e.nativeEvent.contentOffset.x / width);
            if (next < 0 || next >= images.length || next === scrolledTo) return;
            setPage(next);
            onPageChange?.(next);
          }}
        >
          {images.map((uri, i) => (
            <TapArea key={`${i}-${uri}`} label={`Photo ${i + 1} of ${images.length}`} onPress={onPress && (() => onPress(i))} onDoublePress={onDoublePress}>
              <Photo uri={uri} style={{ width, height }} />
            </TapArea>
          ))}
        </ScrollView>
        {many && (
          <View pointerEvents="none" style={{ position: 'absolute', top: 12, right: 12, borderRadius: radius.full, paddingHorizontal: 10, paddingVertical: 5, backgroundColor: '#0000008C' }}>
            <Text variant="tiny" color="#FFFFFF">{`${page + 1}/${images.length}`}</Text>
          </View>
        )}
      </View>
      {many && (
        <View accessible={false} style={{ flexDirection: 'row', justifyContent: 'center', gap: 6 }}>
          {images.map((uri, i) => (
            <Animated.View
              key={`${i}-${uri}`}
              layout={LinearTransition.duration(180)}
              style={{ width: i === page ? 18 : 6, height: 6, borderRadius: 3, backgroundColor: i === page ? c.text : c.outline }}
            />
          ))}
        </View>
      )}
    </View>
  );
}

/** The single tap only counts once a double tap is ruled out. */
function TapArea({ children, label, onPress, onDoublePress }: {
  children: React.ReactNode; label: string; onPress?: () => void; onDoublePress?: () => void;
}) {
  const single = Gesture.Tap().runOnJS(true).enabled(!!onPress).onEnd((_, ok) => { if (ok) onPress?.(); });
  const double = Gesture.Tap().numberOfTaps(2).maxDelay(260).runOnJS(true).onEnd((_, ok) => { if (ok) onDoublePress?.(); });
  return (
    <GestureDetector gesture={onDoublePress ? Gesture.Exclusive(double, single) : single}>
      <View
        accessible
        accessibilityRole={onPress ? 'imagebutton' : 'image'}
        accessibilityLabel={label}
        onAccessibilityTap={onPress}
      >
        {children}
      </View>
    </GestureDetector>
  );
}
