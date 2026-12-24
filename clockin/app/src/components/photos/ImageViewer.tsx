import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { ActivityIndicator, FlatList, Modal, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { CircleButton, Icon } from '../buttons';
import { Text } from '../Text';

type Props = { images: string[]; index: number | null; onClose: () => void };

const MAX_ZOOM = 4;
const DOUBLE_TAP_ZOOM = 2.5;

/** Full-screen photos: swipe between them, pinch or double-tap to zoom. Null `index` means closed. */
export function ImageViewer({ images, index, onClose }: Props) {
  if (index === null || !images.length) return null;
  return (
    <Modal visible transparent animationType="fade" presentationStyle="overFullScreen" statusBarTranslucent onRequestClose={onClose}>
      <GestureHandlerRootView style={{ flex: 1, backgroundColor: '#000000' }}>
        <StatusBar style="light" />
        <SafeAreaProvider>
          <Pages images={images} initial={Math.min(index, images.length - 1)} onClose={onClose} />
        </SafeAreaProvider>
      </GestureHandlerRootView>
    </Modal>
  );
}

function Pages({ images, initial, onClose }: { images: string[]; initial: number; onClose: () => void }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [page, setPage] = useState(initial);
  const [zoomed, setZoomed] = useState(false);
  return (
    <>
      <FlatList
        horizontal
        pagingEnabled
        data={images}
        keyExtractor={(uri, i) => `${i}-${uri}`}
        initialScrollIndex={initial}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        windowSize={3}
        scrollEnabled={!zoomed && images.length > 1}
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={32}
        onScroll={(e) => {
          const next = Math.round(e.nativeEvent.contentOffset.x / width);
          if (next >= 0 && next < images.length) setPage(next);
        }}
        renderItem={({ item }) => <ZoomablePhoto uri={item} width={width} height={height} onZoom={setZoomed} />}
      />
      <View pointerEvents="box-none" style={{ position: 'absolute', top: insets.top + 8, left: 16, right: 16, flexDirection: 'row', alignItems: 'center' }}>
        <CircleButton icon="close" label="Close" color="#2A2B2E" iconColor="#FFFFFF" onPress={onClose} />
        <View pointerEvents="none" style={{ flex: 1, alignItems: 'center' }}>
          {images.length > 1 && (
            <Text variant="label" color="#FFFFFF" style={{ backgroundColor: '#2A2B2E', borderRadius: 16, overflow: 'hidden', paddingHorizontal: 14, paddingVertical: 7 }}>
              {`${page + 1} / ${images.length}`}
            </Text>
          )}
        </View>
        <View style={{ width: 48 }} />
      </View>
    </>
  );
}

function ZoomablePhoto({ uri, width, height, onZoom }: { uri: string; width: number; height: number; onZoom: (zoomed: boolean) => void }) {
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [zoomed, setZoomedState] = useState(false);
  const scale = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const start = useSharedValue({ scale: 1, x: 0, y: 0 });

  const setZoomed = (value: boolean) => {
    setZoomedState(value);
    onZoom(value);
  };
  const clamp = (value: number, size: number, s: number) => {
    'worklet';
    const max = (size * (s - 1)) / 2;
    return Math.min(max, Math.max(-max, value));
  };
  const zoomTo = (s: number, px: number, py: number) => {
    scale.value = withTiming(s);
    x.value = withTiming(clamp(px, width, s));
    y.value = withTiming(clamp(py, height, s));
    setZoomed(s > 1);
  };

  const pinch = Gesture.Pinch()
    .runOnJS(true)
    .onStart(() => {
      setZoomed(true); // stops the pages from scrolling under the pinch
      start.value = { scale: scale.value, x: x.value, y: y.value };
    })
    .onUpdate((e) => {
      const from = start.value;
      const s = Math.min(MAX_ZOOM, Math.max(0.8, from.scale * e.scale));
      const ratio = s / from.scale;
      // Keep the point between the fingers in place
      const fx = e.focalX - width / 2;
      const fy = e.focalY - height / 2;
      scale.value = s;
      x.value = fx - (fx - from.x) * ratio;
      y.value = fy - (fy - from.y) * ratio;
    })
    .onEnd(() => {
      if (scale.value <= 1.02) zoomTo(1, 0, 0);
      else zoomTo(scale.value, x.value, y.value);
    });

  const pan = Gesture.Pan()
    .runOnJS(true)
    .enabled(zoomed)
    .maxPointers(1)
    .onStart(() => {
      start.value = { scale: scale.value, x: x.value, y: y.value };
    })
    .onUpdate((e) => {
      x.value = clamp(start.value.x + e.translationX, width, scale.value);
      y.value = clamp(start.value.y + e.translationY, height, scale.value);
    });

  const doubleTap = Gesture.Tap()
    .runOnJS(true)
    .numberOfTaps(2)
    .maxDelay(300)
    .onEnd((e, ok) => {
      if (!ok) return;
      if (scale.value > 1) return zoomTo(1, 0, 0);
      const move = 1 - DOUBLE_TAP_ZOOM;
      zoomTo(DOUBLE_TAP_ZOOM, (e.x - width / 2) * move, (e.y - height / 2) * move);
    });

  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }, { translateY: y.value }, { scale: scale.value }],
  }));

  return (
    <GestureDetector gesture={Gesture.Simultaneous(pinch, pan, doubleTap)}>
      {/* The gesture area stays still, so finger positions are screen positions */}
      <View collapsable={false} style={{ width, height, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View style={[{ width, height }, style]}>
          <Image
            source={uri}
            contentFit="contain"
            style={StyleSheet.absoluteFill}
            accessibilityLabel="Photo"
            onLoad={() => setState('ready')}
            onError={() => setState('failed')}
          />
        </Animated.View>
        {state !== 'ready' && (
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
            {state === 'loading' ? <ActivityIndicator color="#FFFFFF" /> : <Icon name="broken-image" size={48} color="#FFFFFF" />}
          </View>
        )}
      </View>
    </GestureDetector>
  );
}
