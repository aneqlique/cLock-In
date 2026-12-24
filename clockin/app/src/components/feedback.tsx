import { useEffect, useSyncExternalStore } from 'react';
import { Alert, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { DimensionValue } from 'react-native';
import type { IconName } from '@/lib/categories';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';
import { Button, Icon } from './buttons';
import { Tap } from './Tap';
import { Text } from './Text';

type ToastData = { id: number; message: string; actionLabel?: string; onAction?: () => void };
let current: ToastData | null = null;
let nextId = 1;
let timer: ReturnType<typeof setTimeout>;
const listeners = new Set<() => void>();
const set = (t: ToastData | null) => {
  current = t;
  listeners.forEach((l) => l());
};

/** Short message at the bottom of the screen, optionally with an action like Undo. */
export function toast(message: string, action?: { label: string; onPress: () => void }) {
  clearTimeout(timer);
  set({ id: nextId++, message, actionLabel: action?.label, onAction: action?.onPress });
  timer = setTimeout(() => set(null), action ? 7000 : 3200);
}

/** Already rendered at the root and inside every Sheet. */
export function ToastHost({ bottom = 0 }: { bottom?: number }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const t = useSyncExternalStore((l) => {
    listeners.add(l);
    return () => listeners.delete(l);
  }, () => current);
  if (!t) return null;
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: space.lg, right: space.lg, bottom: insets.bottom + bottom + space.md }}>
      <Animated.View
        key={t.id}
        entering={FadeInDown.duration(220)}
        exiting={FadeOutDown.duration(160)}
        accessibilityLiveRegion="polite"
        style={{
          backgroundColor: c.accent, borderRadius: radius.md, paddingLeft: 20, paddingRight: 8, minHeight: 54,
          flexDirection: 'row', alignItems: 'center', gap: space.sm,
        }}
      >
        <Text color={c.onAccent} style={{ flex: 1, paddingVertical: 14 }}>{t.message}</Text>
        {t.actionLabel && (
          <Tap onPress={() => { set(null); t.onAction?.(); }} style={{ paddingHorizontal: 14, minHeight: 44, justifyContent: 'center' }}>
            <Text variant="label" color={c.sand}>{t.actionLabel}</Text>
          </Tap>
        )}
      </Animated.View>
    </View>
  );
}

/** Native yes/no question. Resolves true only when confirmed. */
export const confirm = (o: { title: string; message?: string; confirmLabel: string; destructive?: boolean }) =>
  new Promise<boolean>((resolve) =>
    Alert.alert(
      o.title,
      o.message,
      [
        { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
        { text: o.confirmLabel, style: o.destructive ? 'destructive' : 'default', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) }
    )
  );

/** Friendly empty or error placeholder with an optional action. */
export function EmptyState({ icon, title, message, actionLabel, onAction }: {
  icon: IconName; title: string; message?: string; actionLabel?: string; onAction?: () => void;
}) {
  const { c } = useTheme();
  return (
    <View style={{ alignItems: 'center', padding: space.xxl, gap: 6 }}>
      <View style={{ width: 76, height: 76, borderRadius: 38, backgroundColor: c.panel, alignItems: 'center', justifyContent: 'center', marginBottom: 10 }}>
        <Icon name={icon} size={32} color={c.textMuted} />
      </View>
      <Text variant="subtitle" center>{title}</Text>
      {message && <Text muted center>{message}</Text>}
      {actionLabel && <Button label={actionLabel} onPress={onAction} variant="primary" style={{ marginTop: space.md }} />}
    </View>
  );
}

/** Pulsing placeholder block. */
export function Skeleton({ height, width = '100%', round = radius.lg }: { height: number; width?: DimensionValue; round?: number }) {
  const { c } = useTheme();
  const opacity = useSharedValue(1);
  useEffect(() => {
    opacity.value = withRepeat(withTiming(0.45, { duration: 750 }), -1, true);
  }, [opacity]);
  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return <Animated.View style={[{ height, width, borderRadius: round, backgroundColor: c.panel }, style]} />;
}
