import * as Haptics from 'expo-haptics';
import { useLayoutEffect, type ReactNode } from 'react';
import { View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Icon } from '@/components/buttons';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

const ROW = 76;
const STEP = ROW + space.xs;

type Item = { key: string; label: string };
type Props<T extends Item> = {
  items: T[];
  disabled?: boolean;
  onMove: (from: number, to: number) => void;
  renderItem: (item: T) => ReactNode;
};

/** Short list with drag handles. Screen readers get "Move up" and "Move down" on the handle. */
export function ReorderList<T extends Item>({ items, disabled, onMove, renderItem }: Props<T>) {
  /** Row being dragged, or -1 */
  const active = useSharedValue(-1);
  const offset = useSharedValue(0);
  const order = items.map((i) => i.key).join();

  // The rows now sit in their new places, so drop the drag offsets.
  useLayoutEffect(() => {
    active.value = -1;
    offset.value = 0;
  }, [order, active, offset]);

  return (
    <View style={{ gap: space.xs }}>
      {items.map((item, index) => (
        <DragRow key={item.key} label={item.label} index={index} count={items.length} {...{ active, offset, disabled, onMove }}>
          {renderItem(item)}
        </DragRow>
      ))}
    </View>
  );
}

function DragRow({ label, index, count, active, offset, disabled, onMove, children }: {
  label: string; index: number; count: number; active: SharedValue<number>; offset: SharedValue<number>;
  disabled?: boolean; onMove: (from: number, to: number) => void; children: ReactNode;
}) {
  const { c } = useTheme();
  const tick = () => void Haptics.selectionAsync().catch(() => {});

  const pan = usePanGesture({
    enabled: !disabled,
    minDistance: 2,
    onActivate: () => {
      'worklet';
      if (active.value !== -1) return;
      active.value = index;
      offset.value = 0;
      scheduleOnRN(tick);
    },
    onUpdate: (e) => {
      'worklet';
      if (active.value !== index) return;
      offset.value = Math.min((count - 1 - index) * STEP, Math.max(-index * STEP, e.translationY));
    },
    onDeactivate: () => {
      'worklet';
      if (active.value !== index) return;
      const to = index + Math.round(offset.value / STEP);
      offset.value = withTiming((to - index) * STEP, { duration: 140 }, (finished) => {
        'worklet';
        if (!finished) return;
        if (to === index) active.value = -1;
        else scheduleOnRN(onMove, index, to);
      });
    },
  });

  const style = useAnimatedStyle(() => {
    const from = active.value;
    if (from === -1) return { transform: [{ translateY: 0 }, { scale: 1 }], zIndex: 0 };
    if (from === index) return { transform: [{ translateY: offset.value }, { scale: 1.02 }], zIndex: 1 };
    const to = from + Math.round(offset.value / STEP);
    const shift = from < index && index <= to ? -STEP : to <= index && index < from ? STEP : 0;
    return { transform: [{ translateY: withTiming(shift, { duration: 160 }) }, { scale: 1 }], zIndex: 0 };
  });

  return (
    <Animated.View
      style={[
        { height: ROW, borderRadius: radius.lg, borderCurve: 'continuous', backgroundColor: c.panel, flexDirection: 'row', alignItems: 'center' },
        style,
      ]}
    >
      <View style={{ flex: 1, alignSelf: 'stretch' }}>{children}</View>
      <GestureDetector gesture={pan}>
        <View
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel={`Reorder ${label}`}
          accessibilityValue={{ text: `${index + 1} of ${count}` }}
          accessibilityActions={[
            { name: 'increment', label: 'Move up' },
            { name: 'decrement', label: 'Move down' },
          ]}
          onAccessibilityAction={({ nativeEvent: { actionName } }) => {
            const to = index + (actionName === 'increment' ? -1 : 1);
            if (!disabled && to >= 0 && to < count) onMove(index, to);
          }}
          style={{ width: 64, height: ROW, alignItems: 'center', justifyContent: 'center' }}
        >
          <Icon name="drag-handle" color={c.textMuted} />
        </View>
      </GestureDetector>
    </Animated.View>
  );
}
