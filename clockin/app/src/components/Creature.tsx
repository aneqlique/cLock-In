import { useEffect, type ReactElement } from 'react';
import Animated, { useAnimatedProps, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { Circle, G, Line, Path, Rect } from 'react-native-svg';
import { useTheme } from '@/theme/ThemeProvider';

const AnimatedG = Animated.createAnimatedComponent(G);
const EYE_Y = 175;

type Props = {
  width: number;
  /** Brows, eyes and nose */
  color?: string;
  /** The clock hands on its nose */
  handColor?: string;
  /** Real time on the nose. Without it, the hands rest as in the logo. */
  time?: Date;
  blink?: boolean;
};

/**
 * The cLock-In creature, traced from the logo. Its shapes are the brand:
 * change its color or texture, never its features.
 */
export function Creature({ width, color, handColor, time, blink }: Props) {
  const { c } = useTheme();
  const ink = color ?? c.text;
  const hands = handColor ?? c.bg;
  const open = useSharedValue(1);

  useEffect(() => {
    if (!blink) return;
    open.value = withRepeat(
      withDelay(3800, withSequence(withTiming(0.12, { duration: 90 }), withTiming(1, { duration: 130 }))),
      -1
    );
    return () => {
      open.value = 1;
    };
  }, [blink, open]);

  const eyes = useAnimatedProps(() => ({
    // Squash around the middle of the eyes
    matrix: [1, 0, 0, open.value, 0, EYE_Y * (1 - open.value)],
  }));

  return (
    <Svg width={width} height={(width * 590) / 632} viewBox="0 0 632 590" accessibilityLabel="cLock-In">
      <CreatureShapes
        ink={ink}
        hands={hands}
        time={time}
        eyes={(shapes) => <AnimatedG animatedProps={eyes as object}>{shapes}</AnimatedG>}
      />
    </Svg>
  );
}

/** The features themselves, on the logo's 632 × 590 canvas. `eyes` can wrap the eyes to move them. */
export function CreatureShapes({ ink, hands, time, eyes = (shapes) => shapes }: {
  ink: string; hands: string; time?: Date; eyes?: (shapes: ReactElement) => ReactElement;
}) {
  const hand = (turns: number, length: number) => {
    const a = turns * 2 * Math.PI - Math.PI / 2;
    return { x1: 306, y1: 408, x2: 306 + Math.cos(a) * length, y2: 408 + Math.sin(a) * length };
  };
  const minute = time ? time.getMinutes() / 60 : 0;
  return (
    <>
      <G fill="none" stroke={ink} strokeWidth={37} strokeLinecap="round">
        <Path d="M214 49C182 20 137 24 98 57C55 92 12 142 46 194" />
        <Path d="M408 58C440 28 487 33 532 65C577 97 617 145 585 192" />
      </G>
      {eyes(
        <>
          <Rect x={143} y={130} width={52} height={91} rx={26} fill={ink} />
          <Rect x={416} y={130} width={52} height={91} rx={26} fill={ink} />
        </>
      )}
      <Circle cx={306} cy={408} r={170} fill={ink} />
      <G stroke={hands} strokeWidth={35} strokeLinecap="round" strokeLinejoin="round" fill="none">
        {time ? (
          <>
            <Line {...hand(((time.getHours() % 12) + minute) / 12, 62)} />
            <Line {...hand(minute, 104)} />
          </>
        ) : (
          <Path d="M245 371L306 432L367 371" />
        )}
      </G>
    </>
  );
}
