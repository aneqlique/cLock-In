import { Image } from 'expo-image';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, Modal, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { dragLimit, fitInside, isUntouched, UNTOUCHED, type Edit } from '@/lib/crop';
import type { IconName } from '@/lib/categories';
import { cropPhoto, openForCrop, type WorkingPhoto } from '@/lib/photos';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { Button, Chip, ChipRow, CircleButton } from '../buttons';
import { toast, ToastHost } from '../feedback';
import { Tap } from '../Tap';
import { Text } from '../Text';
import { Photo } from './Photo';

const SHAPES: { label: string; name: string; ratio: number | null; icon: IconName }[] = [
  { label: 'Original', name: 'Original shape', ratio: null, icon: 'crop-original' },
  { label: '1:1', name: 'Square', ratio: 1, icon: 'crop-square' },
  { label: '4:5', name: 'Portrait, 4 by 5', ratio: 4 / 5, icon: 'crop-portrait' },
  { label: '3:4', name: 'Portrait, 3 by 4', ratio: 3 / 4, icon: 'crop-portrait' },
  { label: '4:3', name: 'Landscape, 4 by 3', ratio: 4 / 3, icon: 'crop-landscape' },
  { label: '16:9', name: 'Wide, 16 by 9', ratio: 16 / 9, icon: 'crop-16-9' },
];
const MAX_ZOOM = 5;

/**
 * Lets people choose the shape of photos and what's in them.
 * Render the first value inside the sheet that asks. The second opens it, and
 * resolves to the photos in order (unchanged ones keep their address), or null if they back out.
 */
export function useCropper(): [ReactNode, (uris: string[]) => Promise<string[] | null>] {
  const [asked, setAsked] = useState<{ uris: string[]; answer: (uris: string[] | null) => void } | null>(null);
  const crop = (uris: string[]) => new Promise<string[] | null>((answer) => setAsked({ uris, answer }));
  const finish = (uris: string[] | null) => {
    setAsked(null);
    // iOS has to finish closing this before another sheet or question can open
    setTimeout(() => asked?.answer(uris), 350);
  };
  return [asked && <Cropper uris={asked.uris} onDone={finish} />, crop];
}

function Cropper({ uris, onDone }: { uris: string[]; onDone: (uris: string[] | null) => void }) {
  return (
    <Modal visible animationType="slide" presentationStyle="fullScreen" statusBarTranslucent onRequestClose={() => onDone(null)}>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <SafeAreaProvider>
          <Editor uris={uris} onDone={onDone} />
        </SafeAreaProvider>
      </GestureHandlerRootView>
    </Modal>
  );
}

function Editor({ uris, onDone }: { uris: string[]; onDone: (uris: string[] | null) => void }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const [index, setIndex] = useState(0);
  const [edits, setEdits] = useState<Edit[]>(() => uris.map(() => UNTOUCHED));
  const [opened, setOpened] = useState<Record<number, WorkingPhoto | 'failed'>>({});
  const [stage, setStage] = useState({ width: 0, height: 0 });
  const [busy, setBusy] = useState(false);
  const photo = opened[index];
  const edit = edits[index];
  const change = (next: Edit) => setEdits((all) => all.map((e, i) => (i === index ? next : e)));

  const opening = useRef(new Set<number>());
  useEffect(() => {
    if (opening.current.has(index)) return;
    opening.current.add(index);
    openForCrop(uris[index]).then(
      (ready) => setOpened((all) => ({ ...all, [index]: ready })),
      () => setOpened((all) => ({ ...all, [index]: 'failed' }))
    );
  }, [index, uris]);

  const save = async () => {
    setBusy(true);
    try {
      const done: string[] = [];
      for (const [i, uri] of uris.entries()) {
        const ready = opened[i];
        done.push(ready && ready !== 'failed' && !isUntouched(edits[i]) ? await cropPhoto(ready, edits[i]) : uri);
      }
      onDone(done);
    } catch {
      setBusy(false);
      toast("Couldn't crop that photo. Try again.");
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <View style={{ paddingTop: insets.top + 6, paddingHorizontal: space.lg, paddingBottom: space.md, flexDirection: 'row', alignItems: 'center', backgroundColor: c.panel, borderBottomLeftRadius: radius.xl, borderBottomRightRadius: radius.xl, borderCurve: 'continuous' }}>
        <CircleButton icon="close" label="Cancel" disabled={busy} onPress={() => onDone(null)} />
        <View style={{ flex: 1 }}>
          <Text variant="title" center accessibilityRole="header">Crop</Text>
          {uris.length > 1 && <Text variant="small" muted center>{`${index + 1} of ${uris.length}`}</Text>}
        </View>
        <View style={{ width: 48 }} />
      </View>

      <View
        pointerEvents={busy ? 'none' : 'auto'}
        onLayout={(e) => setStage({ width: e.nativeEvent.layout.width - space.lg * 2, height: e.nativeEvent.layout.height - space.lg * 2 })}
        style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
      >
        {photo === 'failed' ? (
          <Text muted center style={{ paddingHorizontal: space.xxl }}>{"This photo can't be cropped, but you can still use it."}</Text>
        ) : photo && stage.height > 0 ? (
          <Frame key={`${index}-${edit.ratio}`} photo={photo} edit={edit} stage={stage} onChange={change} />
        ) : (
          <ActivityIndicator color={c.text} accessibilityLabel="Opening the photo" />
        )}
      </View>

      <View pointerEvents={busy ? 'none' : 'auto'} style={{ gap: space.md, paddingBottom: Math.max(insets.bottom, space.lg) }}>
        <Text variant="small" muted center>Pinch to zoom, drag to move</Text>
        <View style={{ paddingHorizontal: space.xl }}>
          <ChipRow>
            {SHAPES.map((s) => (
              <Chip key={s.label} label={s.label} icon={s.icon} tone="accent" selected={edit.ratio === s.ratio} onPress={() => change({ ...UNTOUCHED, ratio: s.ratio })} />
            ))}
          </ChipRow>
        </View>
        {uris.length > 1 && (
          <View style={{ paddingHorizontal: space.xl }}>
            <ChipRow>
              {uris.map((uri, i) => (
                <Tap key={`${i}-${uri}`} haptic accessibilityLabel={`Photo ${i + 1} of ${uris.length}`} accessibilityState={{ selected: i === index }} onPress={() => setIndex(i)}>
                  <Photo uri={uri} style={{ width: 52, height: 52, borderRadius: radius.sm, borderWidth: 2, borderColor: i === index ? c.accent : 'transparent' }} />
                </Tap>
              ))}
            </ChipRow>
          </View>
        )}
        <View style={{ paddingHorizontal: space.lg }}>
          <Button label={uris.length > 1 ? `Use ${uris.length} photos` : 'Use photo'} icon="check" loading={busy} onPress={save} />
        </View>
      </View>
      <ToastHost bottom={72} />
    </View>
  );
}

/** The photo behind a frame of the chosen shape. Starts over when the shape changes. */
function Frame({ photo, edit, stage, onChange }: { photo: WorkingPhoto; edit: Edit; stage: { width: number; height: number }; onChange: (edit: Edit) => void }) {
  const ratio = edit.ratio ?? photo.width / photo.height;
  const frame = fitInside(stage, ratio);
  const shown = fitInside(photo, ratio);
  const size = { width: (frame.width * photo.width) / shown.width, height: (frame.height * photo.height) / shown.height };
  const zoom = useSharedValue(edit.zoom);
  const x = useSharedValue(edit.x * frame.width);
  const y = useSharedValue(edit.y * frame.height);
  const start = useSharedValue({ zoom: 1, x: 0, y: 0, fx: 0, fy: 0 });

  const moveTo = (nextZoom: number, nextX: number, nextY: number) => {
    const limit = dragLimit(photo, ratio, nextZoom);
    const within = (value: number, max: number) => Math.min(max, Math.max(-max, value));
    zoom.value = nextZoom;
    x.value = within(nextX, limit.x * frame.width);
    y.value = within(nextY, limit.y * frame.height);
  };
  const keep = () => onChange({ ratio: edit.ratio, zoom: zoom.value, x: x.value / frame.width, y: y.value / frame.height });

  const pan = Gesture.Pan()
    .runOnJS(true)
    .maxPointers(1)
    .onStart(() => { start.value = { ...start.value, zoom: zoom.value, x: x.value, y: y.value }; })
    .onUpdate((e) => moveTo(zoom.value, start.value.x + e.translationX, start.value.y + e.translationY))
    .onEnd(keep);
  const pinch = Gesture.Pinch()
    .runOnJS(true)
    .onStart((e) => { start.value = { zoom: zoom.value, x: x.value, y: y.value, fx: e.focalX - frame.width / 2, fy: e.focalY - frame.height / 2 }; })
    .onUpdate((e) => {
      const from = start.value;
      const next = Math.min(MAX_ZOOM, Math.max(1, from.zoom * e.scale));
      // Keeps the point between the fingers in place
      moveTo(next, from.fx - ((from.fx - from.x) * next) / from.zoom, from.fy - ((from.fy - from.y) * next) / from.zoom);
    })
    .onEnd(keep);

  const moving = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }, { translateY: y.value }, { scale: zoom.value }] }));
  const line = { position: 'absolute', backgroundColor: '#FFFFFF80' } as const;
  return (
    <GestureDetector gesture={Gesture.Race(pinch, pan)}>
      <View collapsable={false} accessible accessibilityLabel="Your photo in its new shape" style={{ ...frame, borderRadius: radius.md, borderCurve: 'continuous', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View style={[size, { flexShrink: 0 }, moving]}>
          <Image source={photo.uri} style={StyleSheet.absoluteFill} contentFit="fill" />
        </Animated.View>
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          {(['33.33%', '66.66%'] as const).map((at) => (
            <View key={at} style={StyleSheet.absoluteFill}>
              <View style={{ ...line, left: at, top: 0, bottom: 0, width: StyleSheet.hairlineWidth }} />
              <View style={{ ...line, top: at, left: 0, right: 0, height: StyleSheet.hairlineWidth }} />
            </View>
          ))}
        </View>
      </View>
    </GestureDetector>
  );
}
