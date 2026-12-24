import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import type { Look, Outfit } from '@/lib/character';
import type { CharacterKind } from '@/lib/types';
import { PICTURES, RATIO } from './pictures';

/** The character standing still, for small places. */
export function CharacterPicture({ kind = 'boy', outfit, width }: { kind?: CharacterKind; outfit: Outfit; width: number }) {
  return <Image source={PICTURES[kind][outfit].still} style={{ width, height: width * RATIO }} contentFit="contain" />;
}

const WAVE = [0, 1, 0, 1, 0, null] as const;
const WAVE_STEP = 170;

/** The character, breathing. It waves when tapped, and hops when `cheers` goes up. */
export function Character({ look, width, cheers = 0 }: { look: Look; width: number; cheers?: number }) {
  const { still, wave } = PICTURES[look.kind][look.outfit];
  const calm = useReducedMotion();
  const breath = useSharedValue(0);
  const hop = useSharedValue(0);
  const [arm, setArm] = useState<0 | 1 | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    if (calm) return;
    breath.value = withRepeat(withTiming(1, { duration: 1700, easing: Easing.inOut(Easing.sin) }), -1, true);
    return () => cancelAnimation(breath);
  }, [breath, calm]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const jump = (height: number) => {
    if (calm) return;
    hop.value = withSequence(withTiming(-height, { duration: 170, easing: Easing.out(Easing.quad) }), withSpring(0, { damping: 8, stiffness: 190 }));
  };
  const lastCheers = useRef(cheers);
  useEffect(() => {
    if (cheers > lastCheers.current) jump(width * 0.12);
    lastCheers.current = cheers;
  });

  const sayHi = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    jump(width * 0.04);
    timers.current.forEach(clearTimeout);
    timers.current = WAVE.map((next, i) => setTimeout(() => setArm(next), i * WAVE_STEP));
  };

  // Grows from the feet, so it stays on the ground
  const moving = useAnimatedStyle(() => ({
    transform: [{ translateY: hop.value }, { scaleY: 1 + breath.value * 0.014 }, { scaleX: 1 - breath.value * 0.005 }],
  }));
  const picture = (source: number, shown: boolean) => (
    <Image key={source} source={source} contentFit="contain" style={[StyleSheet.absoluteFill, { opacity: shown ? 1 : 0 }]} />
  );
  return (
    <Pressable accessibilityRole="imagebutton" accessibilityLabel={`Your character. ${look.label}`} accessibilityHint="Waves at you" onPress={sayHi}>
      <Animated.View style={[{ width, height: width * RATIO, transformOrigin: 'bottom' }, moving]}>
        {picture(still, arm === null)}
        {picture(wave[0], arm === 0)}
        {picture(wave[1], arm === 1)}
      </Animated.View>
    </Pressable>
  );
}
