import { useRef } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { Photo } from './Photo';
import { useRatios } from './ratios';

const GAP = space.sm;
// Several photos share one height, and always reach past the screen so there's something to slide to
const ROW_HEIGHT = 0.76;
const ONE_MAX_HEIGHT = 1.15;
const NARROWEST = 0.7;
const WIDEST = 1.6;

type Props = {
  images: string[];
  /** The full width it slides across, edge to edge */
  width: number;
  /** Space before the first photo and after the last */
  inset: number;
  onPress?: (index: number) => void;
  onDoublePress?: () => void;
  /** The photo in focus: the first at the start, the last at the end */
  onPageChange?: (index: number) => void;
};

/** Photos side by side, each in its own shape. Slide sideways to see the rest. */
export function PhotoCarousel({ images, width, inset, onPress, onDoublePress, onPageChange }: Props) {
  const { c } = useTheme();
  const { ratios, learn } = useRatios(images);
  const focused = useRef(0);
  if (!images.length) return null;

  const room = width - inset * 2;
  const many = images.length > 1;
  const sizes = ratios.map((ratio) => {
    if (many) return { width: Math.min(room, width * ROW_HEIGHT * Math.min(WIDEST, Math.max(NARROWEST, ratio))), height: width * ROW_HEIGHT };
    const wide = Math.min(room, width * ONE_MAX_HEIGHT * ratio);
    return { width: wide, height: Math.min(width * ONE_MAX_HEIGHT, wide / ratio) };
  });
  const starts = sizes.map((_, i) => sizes.slice(0, i).reduce((sum, s) => sum + s.width + GAP, 0));
  const end = Math.max(0, starts[starts.length - 1] + sizes[sizes.length - 1].width + inset * 2 - width);

  const focus = (offset: number) => {
    // Looks at the left edge at the start, and moves to the right edge by the end
    const point = offset + (end ? Math.min(1, Math.max(0, offset / end)) : 0) * width - inset;
    const next = Math.max(0, starts.findLastIndex((s) => s <= point));
    if (next === focused.current) return;
    focused.current = next;
    onPageChange?.(next);
  };

  return (
    <ScrollView
      horizontal
      scrollEnabled={many}
      showsHorizontalScrollIndicator={false}
      decelerationRate="fast"
      snapToOffsets={many ? starts.map((s) => Math.min(s, end)) : undefined}
      scrollEventThrottle={32}
      onScroll={(e) => focus(e.nativeEvent.contentOffset.x)}
      style={{ width }}
      contentContainerStyle={{ gap: GAP, paddingHorizontal: inset }}
    >
      {images.map((uri, i) => (
        <TapArea key={`${i}-${uri}`} label={`Photo ${i + 1} of ${images.length}`} onPress={onPress && (() => onPress(i))} onDoublePress={onDoublePress}>
          <Photo uri={uri} learn={learn} style={[sizes[i], { borderRadius: radius.md, borderCurve: 'continuous', borderWidth: StyleSheet.hairlineWidth, borderColor: c.line }]} />
        </TapArea>
      ))}
    </ScrollView>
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
