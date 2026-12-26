import * as Haptics from 'expo-haptics';
import { useLayoutEffect, useState } from 'react';
import { View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { CircleButton, Icon } from '../buttons';
import { Tap } from '../Tap';
import { Text } from '../Text';
import { Photo } from './Photo';

const COLUMNS = 3;
const GAP = space.sm;
const HOLD = 220; // ms, so a quick swipe still scrolls the page

export type GridPhoto = { id: string; uri: string; /** Not uploaded yet, so it can still be cropped */ isNew?: boolean };

/** Uploaded photos. The place is in the id, because the same photo can be there twice. */
export const savedPhotos = (urls: string[]): GridPhoto[] => urls.map((uri, i) => ({ id: `${urls.indexOf(uri) === i ? '' : i}${uri}`, uri }));

/** The same list with one item moved to another place. */
export const moved = <T,>(list: T[], from: number, to: number): T[] => {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
};

type Props = {
  photos: GridPhoto[];
  disabled?: boolean;
  onMove: (from: number, to: number) => void;
  /** Only for photos that aren't uploaded yet */
  onCrop?: (index: number) => void;
  onRemove?: (index: number) => void;
  /** Adds a tile at the end that asks for more */
  onAdd?: () => void;
};

/** Photos in the order they'll slide by. Hold one and drag it to another place. */
export function PhotoGrid({ photos, disabled, onMove, onCrop, onRemove, onAdd }: Props) {
  const { c } = useTheme();
  const [width, setWidth] = useState(0);
  const size = Math.floor((width - GAP * (COLUMNS - 1)) / COLUMNS);
  const active = useSharedValue(-1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const order = photos.map((p) => p.id).join('\n');

  // The photos now sit in their new places, so drop the drag offsets
  useLayoutEffect(() => {
    active.value = -1;
    x.value = 0;
    y.value = 0;
  }, [order, active, x, y]);

  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: GAP }}>
      {size > 0 && photos.map((photo, i) => (
        <Tile
          key={photo.id}
          index={i}
          count={photos.length}
          onCrop={photo.isNew && onCrop ? () => onCrop(i) : undefined}
          onRemove={onRemove && (() => onRemove(i))}
          {...{ photo, size, active, x, y, disabled, onMove }}
        />
      ))}
      {size > 0 && onAdd && (
        <Tap
          haptic
          disabled={disabled}
          accessibilityLabel="Add photos"
          onPress={onAdd}
          style={{ width: size, height: size, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', gap: 4, backgroundColor: c.circle }}
        >
          <Icon name="add-photo-alternate" color={c.textMuted} />
          <Text variant="label" muted>Add</Text>
        </Tap>
      )}
    </View>
  );
}

function Tile({ photo, index, count, size, active, x, y, disabled, onMove, onCrop, onRemove }: {
  photo: GridPhoto; index: number; count: number; size: number;
  active: SharedValue<number>; x: SharedValue<number>; y: SharedValue<number>;
  disabled?: boolean; onMove: (from: number, to: number) => void; onCrop?: () => void; onRemove?: () => void;
}) {
  const step = size + GAP;
  const tick = () => void Haptics.selectionAsync().catch(() => {});
  /** Where the dragged photo would land */
  const target = (from: number) => {
    'worklet';
    const column = Math.min(COLUMNS - 1, Math.max(0, (from % COLUMNS) + Math.round(x.value / step)));
    const row = Math.max(0, Math.floor(from / COLUMNS) + Math.round(y.value / step));
    return Math.min(count - 1, row * COLUMNS + column);
  };

  const pan = usePanGesture({
    enabled: !disabled && count > 1,
    activateAfterLongPress: HOLD,
    onActivate: () => {
      'worklet';
      if (active.value !== -1) return;
      active.value = index;
      scheduleOnRN(tick);
    },
    onUpdate: (e) => {
      'worklet';
      if (active.value !== index) return;
      x.value = e.translationX;
      y.value = e.translationY;
    },
    onDeactivate: () => {
      'worklet';
      if (active.value !== index) return;
      const to = target(index);
      x.value = withTiming(((to % COLUMNS) - (index % COLUMNS)) * step, { duration: 140 });
      y.value = withTiming((Math.floor(to / COLUMNS) - Math.floor(index / COLUMNS)) * step, { duration: 140 }, (finished) => {
        'worklet';
        if (!finished) return;
        if (to === index) active.value = -1;
        else scheduleOnRN(onMove, index, to);
      });
    },
  });

  const style = useAnimatedStyle(() => {
    const from = active.value;
    if (from === -1) return { transform: [{ translateX: 0 }, { translateY: 0 }, { scale: 1 }], zIndex: 0 };
    if (from === index) return { transform: [{ translateX: x.value }, { translateY: y.value }, { scale: 1.06 }], zIndex: 1 };
    const to = target(from);
    const place = from < index && index <= to ? index - 1 : to <= index && index < from ? index + 1 : index;
    return {
      transform: [
        { translateX: withTiming(((place % COLUMNS) - (index % COLUMNS)) * step, { duration: 160 }) },
        { translateY: withTiming((Math.floor(place / COLUMNS) - Math.floor(index / COLUMNS)) * step, { duration: 160 }) },
        { scale: 1 },
      ],
      zIndex: 0,
    };
  });

  const picture = <Photo uri={photo.uri} style={{ width: size, height: size, borderRadius: radius.md }} />;
  return (
    <Animated.View style={style}>
      <GestureDetector gesture={pan}>
        <View
          collapsable={false}
          accessible
          accessibilityRole={onCrop ? 'button' : 'image'}
          accessibilityLabel={`Photo ${index + 1} of ${count}${onCrop ? ', tap to crop' : ''}`}
          accessibilityActions={count > 1 ? [{ name: 'earlier', label: 'Move earlier' }, { name: 'later', label: 'Move later' }] : undefined}
          onAccessibilityTap={onCrop}
          onAccessibilityAction={({ nativeEvent: { actionName } }) => {
            const to = index + (actionName === 'earlier' ? -1 : 1);
            if (!disabled && to >= 0 && to < count) onMove(index, to);
          }}
        >
          {onCrop ? <Tap haptic disabled={disabled} onPress={onCrop}>{picture}</Tap> : picture}
          {count > 1 && (
            <View pointerEvents="none" style={{ position: 'absolute', left: 6, bottom: 6, minWidth: 24, height: 24, borderRadius: 12, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: '#000000A6' }}>
              <Text variant="tiny" color="#FFFFFF">{index + 1}</Text>
            </View>
          )}
          {onCrop && (
            <View pointerEvents="none" style={{ position: 'absolute', right: 6, bottom: 6, width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: '#000000A6' }}>
              <Icon name="crop" size={13} color="#FFFFFF" />
            </View>
          )}
        </View>
      </GestureDetector>
      {onRemove && (
        <CircleButton
          icon="close" label={`Remove photo ${index + 1}`} size={28} color="#000000A6" iconColor="#FFFFFF" disabled={disabled} onPress={onRemove}
          style={{ position: 'absolute', top: 6, right: 6 }}
        />
      )}
    </Animated.View>
  );
}
