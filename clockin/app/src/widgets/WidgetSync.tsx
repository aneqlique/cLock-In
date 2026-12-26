import { useEffect, useMemo, useRef } from 'react';
import { PixelRatio, Platform, View } from 'react-native';
import Svg from 'react-native-svg';
import { ClockFace } from '@/features/clock/Dial';
import { useMoments } from '@/features/moments/moments';
import { formatClock } from '@/lib/dates';
import { isOnClock } from '@/lib/tasks';
import { useCategories, useClockTasks, useNow } from '@/state/data';
import { useClockColor } from '@/state/clockStyle';
import { useUse24h, useUser } from '@/state/session';
import { startWidgetRefresh } from './background';
import { updateCharacter, updateClock, updateDigital, updateMoment, updateTodo } from './update';

// Widgets have little memory, so the pictures are 640 pixels wide on every screen
const PIXELS = 640;
const FACE = PIXELS / PixelRatio.get();
// toDataURL takes points on iOS and pixels on Android
const PNG_SIZE = Platform.OS === 'ios' ? FACE : PIXELS;

// Only iOS can tint the home screen's widgets
const TINTS = Platform.OS === 'ios';

const toPng = (svg: Svg | null) => new Promise<string>((resolve) => svg?.toDataURL(resolve, { width: PNG_SIZE, height: PNG_SIZE }));
const report = (e: unknown) => {
  if (__DEV__) console.warn('Updating a widget failed', e);
};

/** Keeps the home screen widgets in step with the app. Draws the clock faces out of sight. */
export function WidgetSync() {
  const { data, clockTasks } = useClockTasks();
  const { data: people, dataUpdatedAt } = useMoments();
  const { _id: me, character } = useUser();
  const use24h = useUse24h();
  const { byKey } = useCategories();
  const now = useNow();
  const clockColor = useClockColor();
  const halfHour = Math.floor(now.getTime() / 1_800_000);
  const today = useMemo(() => clockTasks.filter((t) => isOnClock(t, new Date(halfHour * 1_800_000))), [clockTasks, halfHour]);
  const face = useRef<Svg>(null);
  const empty = useRef<Svg>(null);
  const tinted = useRef<Svg>(null);
  const tintedEmpty = useRef<Svg>(null);

  // Read when the widget updates, so checking friends every minute doesn't redraw it every minute
  const checked = useRef(dataUpdatedAt);
  useEffect(() => {
    checked.current = dataUpdatedAt;
  }, [dataUpdatedAt]);

  useEffect(() => void startWidgetRefresh(), []);

  useEffect(() => {
    if (!data) return;
    let active = true;
    // Waits a moment, so several quick changes count as one and the faces are drawn
    const timer = setTimeout(async () => {
      try {
        updateTodo(clockTasks, use24h);
        updateDigital(clockTasks, use24h);
        const [today, later, todayTinted, laterTinted] = await Promise.all([
          toPng(face.current), toPng(empty.current), TINTS ? toPng(tinted.current) : '', TINTS ? toPng(tintedEmpty.current) : '',
        ]);
        if (active) updateClock({ face: today, tinted: todayTinted }, { face: later, tinted: laterTinted });
      } catch (e) {
        report(e);
      }
    }, 800);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [data, clockTasks, use24h, halfHour, clockColor]);

  useEffect(() => {
    if (!data) return;
    const friends = people && { people, me, when: formatClock(new Date(checked.current), use24h) };
    const timer = setTimeout(() => void updateCharacter(clockTasks, byKey, character, friends).catch(report), 800);
    return () => clearTimeout(timer);
  }, [data, clockTasks, byKey, halfHour, character, people, me, use24h]);

  useEffect(() => {
    if (people) updateMoment(people, me, use24h).catch(report);
  }, [people, me, use24h]);

  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ position: 'absolute', left: -FACE * 3, top: 0 }}>
      <ClockFace ref={face} size={FACE} tasks={today} color={clockColor} />
      <ClockFace ref={empty} size={FACE} tasks={[]} color={clockColor} />
      {TINTS && (
        <>
          <ClockFace ref={tinted} size={FACE} tasks={today} night />
          <ClockFace ref={tintedEmpty} size={FACE} tasks={[]} night />
        </>
      )}
    </View>
  );
}
