import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { memo, useEffect, useRef, type Ref } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Circle, G, Line, Path, Text as SvgText } from 'react-native-svg';
import { Creature, CreatureShapes } from '@/components/Creature';
import { Grain } from '@/components/Panel';
import { Text } from '@/components/Text';
import { categoryIcon, type IconName } from '@/lib/categories';
import { formatClock, formatDuration, formatHourLabel } from '@/lib/dates';
import { coversMinute, type ClockTask } from '@/lib/tasks';
import type { ClockStyle } from '@/state/clockStyle';
import { useCategories } from '@/state/data';
import { useUse24h } from '@/state/session';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, palette, tintOn } from '@/theme/tokens';
import { minutesLeft } from './NowCard';

const TAU = Math.PI * 2;
const angleOf = (minute: number) => (minute / 1440) * TAU - Math.PI / 2;

/** Face colors: `ink` draws on the face, `track` sits behind the arcs. */
type Skin = { face: string; ink: string; track: string; dark: boolean };

function skinFor(style: ClockStyle, dark: boolean, hour: number, allDone: boolean): Skin {
  if (style === 'classic') return { face: dark ? palette.night : '#151515', ink: palette.cream, track: '#FFFFFF14', dark: true };
  if (allDone) return { face: '#C9CFB2', ink: palette.ink, track: '#FFFFFF80', dark: false }; // pleased: pale olive
  if (hour >= 21 || hour < 6) return { face: '#211E1B', ink: palette.cream, track: '#FFFFFF17', dark: true }; // asleep: soft black
  if (hour >= 18) return { face: '#D5C7B0', ink: palette.ink, track: '#FFFFFF73', dark: false }; // winding down: deeper beige
  return { face: '#E9E0D1', ink: palette.ink, track: '#FFFFFF99', dark: false }; // awake: beige
}

type Props = {
  size: number;
  style: ClockStyle;
  tasks: ClockTask[];
  current: ClockTask | null;
  next: ClockTask | null;
  now: Date;
  onTaskPress: (task: ClockTask) => void;
};

/**
 * The 24-hour clock: today's tasks as arcs around the ring and a hand at the
 * current time. In the cute style the face is the creature's head; its shapes
 * never change, only the color and grain follow the time of day.
 */
export function Dial({ size, style, tasks, current, next, now, onTaskPress }: Props) {
  const { dark } = useTheme();
  const { byKey } = useCategories();
  const use24h = useUse24h();
  const cute = style === 'cute';
  const doneCount = tasks.filter((t) => t.done).length;
  const allDone = tasks.length > 0 && doneCount === tasks.length;
  const skin = skinFor(style, dark, now.getHours(), allDone);

  const mid = size / 2;
  const r = mid - 6; // room for the sun and moon on the rim
  const trackR = r * 0.775;
  const trackW = r * 0.17;
  const at = (angle: number, distance: number) => ({ x: mid + Math.cos(angle) * distance, y: mid + Math.sin(angle) * distance });

  // A happy bounce when something gets finished
  const scale = useSharedValue(1);
  const lastDone = useRef(doneCount);
  useEffect(() => {
    if (cute && doneCount > lastDone.current) {
      scale.value = withSequence(withTiming(0.96, { duration: 110 }), withSpring(1, { damping: 7, stiffness: 180 }));
    }
    lastDone.current = doneCount;
  }, [cute, doneCount, scale]);
  const bounce = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const pressAt = (x: number, y: number) => {
    const dx = x - mid;
    const dy = y - mid;
    if (Math.abs(Math.hypot(dx, dy) - trackR) > trackW * 0.8) return;
    const turn = (Math.atan2(dy, dx) + Math.PI / 2 + TAU) % TAU;
    const hits = tasks.filter((t) => coversMinute(t, Math.floor((turn / TAU) * 1440)));
    const hit = hits.find((t) => t.id === current?.id) ?? hits.find((t) => !t.done) ?? hits[0];
    if (hit) onTaskPress(hit);
  };

  const nowAngle = angleOf(now.getHours() * 60 + now.getMinutes());
  const handFrom = at(nowAngle, trackR - trackW / 2 - 6);
  const handTo = at(nowAngle, r * 0.96);
  const dot = at(nowAngle, trackR);

  return (
    <Animated.View style={[{ width: size, height: size }, bounce]}>
      <Pressable
        onPress={(e) => pressAt(e.nativeEvent.locationX, e.nativeEvent.locationY)}
        accessibilityRole="image"
        accessibilityLabel={`24-hour clock, ${formatClock(now, use24h)}, ${tasks.length} ${tasks.length === 1 ? 'task' : 'tasks'}`}
        style={{ width: size, height: size }}
      >
        <View pointerEvents="none" style={{ width: size, height: size }}>
          <View
            style={{
              position: 'absolute', left: 6, top: 6, width: r * 2, height: r * 2, borderRadius: r,
              overflow: 'hidden', backgroundColor: skin.face,
            }}
          >
            {cute && <Grain opacity={0.7} />}
          </View>
          <Svg width={size} height={size} style={{ position: 'absolute' }}>
            <Circle cx={mid} cy={mid} r={trackR} strokeWidth={trackW} stroke={skin.track} fill="none" />
            <Ticks mid={mid} r={r} ink={skin.ink} use24h={use24h} />
            {tasks.map((t) => (
              <TaskArc
                key={t.id}
                task={t}
                current={t.id === current?.id}
                tint={tintOn(skin.dark, byKey(t.category).color)}
                icon={categoryIcon(byKey(t.category).icon)}
                nowAngle={nowAngle}
                ink={skin.ink}
                mid={mid}
                trackR={trackR}
                trackW={trackW}
              />
            ))}
            <Line x1={handFrom.x} y1={handFrom.y} x2={handTo.x} y2={handTo.y} stroke={skin.ink} strokeWidth={2.5} strokeLinecap="round" />
            <Circle cx={dot.x} cy={dot.y} r={7} fill={skin.face} />
            <Circle cx={dot.x} cy={dot.y} r={5} fill={skin.ink} />
            {cute && <SunOrMoon {...at(nowAngle, r * 0.955)} day={now.getHours() >= 6 && now.getHours() < 18} />}
          </Svg>
          <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' }}>
            {cute ? (
              <>
                <Creature width={r * 0.62} color={skin.ink} handColor={skin.face} time={now} blink />
                <Text variant="title" color={skin.ink} maxFontSizeMultiplier={1.1} style={{ marginTop: 2 }}>
                  {formatClock(now, use24h)}
                </Text>
              </>
            ) : (
              <View style={{ width: r * 0.92, alignItems: 'center' }}>
                <Text variant="h1" color={skin.ink} maxFontSizeMultiplier={1.1}>{formatClock(now, use24h)}</Text>
                <Text variant="label" color={skin.ink} numberOfLines={1} maxFontSizeMultiplier={1.1}>
                  {current ? current.title : 'Free time'}
                </Text>
                {(current || next) && (
                  <Text variant="tiny" color={`${skin.ink}B3`} center numberOfLines={2} maxFontSizeMultiplier={1.1}>
                    {current ? `${formatDuration(minutesLeft(current, now))} left` : `Next: ${next!.title} · ${formatClock(next!.start, use24h)}`}
                  </Text>
                )}
              </View>
            )}
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

/** The cute clock as one still drawing, without a hand, for the home screen widget. */
export function ClockFace({ size, tasks, night = false, ref }: { size: number; tasks: ClockTask[]; night?: boolean; ref: Ref<Svg> }) {
  const { byKey } = useCategories();
  const use24h = useUse24h();
  const mid = size / 2;
  const r = mid - 2;
  const allDone = tasks.length > 0 && tasks.every((t) => t.done);
  const skin = skinFor('cute', false, night ? 23 : 12, allDone && !night);
  const width = r * 0.72;
  return (
    <Svg ref={ref} width={size} height={size}>
      <Circle cx={mid} cy={mid} r={r} fill={skin.face} />
      <Circle cx={mid} cy={mid} r={r * 0.775} strokeWidth={r * 0.17} stroke={skin.track} fill="none" />
      <Ticks mid={mid} r={r} ink={skin.ink} use24h={use24h} />
      {tasks.map((t) => (
        <TaskArc
          key={t.id}
          task={t}
          current={false}
          tint={tintOn(skin.dark, byKey(t.category).color)}
          icon={categoryIcon(byKey(t.category).icon)}
          nowAngle={NaN} // no hand to make room for
          ink={skin.ink}
          mid={mid}
          trackR={r * 0.775}
          trackW={r * 0.17}
        />
      ))}
      <G transform={`translate(${mid - width / 2} ${mid - width * 0.47}) scale(${width / 632})`}>
        <CreatureShapes ink={skin.ink} hands={skin.face} />
      </G>
    </Svg>
  );
}

const TICKS = Array.from({ length: 96 }, (_, i) => i);
const LABELS = [0, 3, 6, 9, 12, 15, 18, 21];

/** Every 15 minutes, longer each hour, longest every 3 hours, with hour labels inside the ring. */
const Ticks = memo(function Ticks({ mid, r, ink, use24h }: { mid: number; r: number; ink: string; use24h: boolean }) {
  const fontSize = r * 0.078;
  return (
    <G>
      {TICKS.map((i) => {
        const a = angleOf(i * 15);
        const hour = i % 4 === 0;
        const major = i % 12 === 0;
        const inner = r * (major ? 0.885 : hour ? 0.915 : 0.95);
        const outer = r * 0.972;
        return (
          <Line
            key={i}
            x1={mid + Math.cos(a) * inner}
            y1={mid + Math.sin(a) * inner}
            x2={mid + Math.cos(a) * outer}
            y2={mid + Math.sin(a) * outer}
            stroke={ink}
            strokeOpacity={hour ? 0.45 : 0.14}
            strokeWidth={major ? 2.4 : 1.2}
            strokeLinecap="round"
          />
        );
      })}
      {LABELS.map((h) => {
        const a = angleOf(h * 60);
        return (
          <SvgText
            key={h}
            x={mid + Math.cos(a) * r * 0.585}
            y={mid + Math.sin(a) * r * 0.585 + fontSize * 0.35}
            fill={ink}
            fillOpacity={0.7}
            fontFamily={fonts.bold}
            fontSize={fontSize}
            textAnchor="middle"
          >
            {formatHourLabel(h, use24h)}
          </SvgText>
        );
      })}
    </G>
  );
});

/** A ring segment with soft corners, from angle a0 to a1. */
function arcPath(mid: number, inner: number, outer: number, a0: number, a1: number): string {
  const corner = Math.min(10, (outer - inner) / 2, (inner * (a1 - a0)) / 2);
  const p = (radius: number, a: number) => `${(mid + Math.cos(a) * radius).toFixed(2)} ${(mid + Math.sin(a) * radius).toFixed(2)}`;
  const o = corner / outer;
  const i = corner / inner;
  const large = (from: number, to: number) => (to - from > Math.PI ? 1 : 0);
  return [
    `M${p(outer, a0 + o)}`,
    `A${outer} ${outer} 0 ${large(a0 + o, a1 - o)} 1 ${p(outer, a1 - o)}`,
    `Q${p(outer, a1)} ${p(outer - corner, a1)}`,
    `L${p(inner + corner, a1)}`,
    `Q${p(inner, a1)} ${p(inner, a1 - i)}`,
    `A${inner} ${inner} 0 ${large(a0 + i, a1 - i)} 0 ${p(inner, a0 + i)}`,
    `Q${p(inner, a0)} ${p(inner + corner, a0)}`,
    `L${p(outer - corner, a0)}`,
    `Q${p(outer, a0)} ${p(outer, a0 + o)}Z`,
  ].join('');
}

function TaskArc({ task, current, tint, icon, nowAngle, ink, mid, trackR, trackW }: {
  task: ClockTask; current: boolean; tint: ReturnType<typeof tintOn>; icon: IconName; nowAngle: number; ink: string; mid: number; trackR: number; trackW: number;
}) {
  const sweep = (task.duration / 1440) * TAU;
  const gap = Math.min(0.012, sweep * 0.15);
  const a0 = angleOf(task.startMinute) + gap;
  const a1 = Math.max(a0 + 0.004, a0 + sweep - gap * 2);
  const path = arcPath(mid, trackR - trackW / 2, trackR + trackW / 2, a0, a1);

  // The title when most of it fits, otherwise the category's icon
  const length = (a1 - a0) * trackR;
  const titleSize = Math.min(11.5, trackW * 0.42);
  const letterWidth = titleSize * 0.58;
  const letters = Array.from(task.title);
  const fits = Math.floor((length * 0.85) / letterWidth);
  const title = letters.length <= fits ? task.title : fits >= 9 ? `${letters.slice(0, fits - 1).join('').trimEnd()}…` : null;
  const glyph = length >= 20 ? String.fromCodePoint(MaterialIcons.glyphMap[icon] as number) : '';
  const fontSize = title ? titleSize : Math.min(16, trackW * 0.55);
  const middle = (a0 + a1) / 2;
  // Leave it out where the hand would cover it
  const halfWidth = title ? (Array.from(title).length * letterWidth) / 2 : fontSize / 2;
  const fromHand = Math.abs(Math.atan2(Math.sin(nowAngle - middle), Math.cos(nowAngle - middle))) * trackR;
  const label = fromHand < halfWidth + 8 ? '' : (title ?? glyph);
  const x = mid + Math.cos(middle) * trackR;
  const y = mid + Math.sin(middle) * trackR;
  // Read left to right: along the ring on the top half, flipped below
  const turn = ((Math.sin(middle) > 0 ? middle - Math.PI / 2 : middle + Math.PI / 2) * 180) / Math.PI;

  return (
    <G>
      {current && <Path d={path} fill="none" stroke={tint.fill} strokeOpacity={0.4} strokeWidth={9} strokeLinejoin="round" />}
      <Path d={path} fill={tint.fill} fillOpacity={task.done ? 0.38 : 1} stroke={current ? ink : 'none'} strokeWidth={current ? 2 : 0} />
      {!!label && (
        <SvgText
          x={x}
          y={y + fontSize * (title ? 0.35 : 0.5)}
          transform={`rotate(${turn} ${x} ${y})`}
          fill={task.done ? ink : tint.on}
          fillOpacity={task.done ? 0.6 : 1}
          fontFamily={title ? fonts.extrabold : 'material'}
          fontSize={fontSize}
          textAnchor="middle"
        >
          {label}
        </SvgText>
      )}
    </G>
  );
}

/** Travels around the rim with the hour hand. */
function SunOrMoon({ x, y, day }: { x: number; y: number; day: boolean }) {
  if (!day) {
    return (
      <G transform={`translate(${x} ${y})`}>
        <Circle r={12} fill={palette.cream} />
        <Path d="M3.2 -6.4A6.8 6.8 0 1 0 6.4 3.2A5.4 5.4 0 0 1 3.2 -6.4Z" fill="#354024" />
      </G>
    );
  }
  return (
    <G transform={`translate(${x} ${y})`}>
      <Circle r={12} fill={palette.ink} />
      <Circle r={4} fill="#E9E0D1" />
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * TAU;
        return (
          <Line
            key={i}
            x1={Math.cos(a) * 6}
            y1={Math.sin(a) * 6}
            x2={Math.cos(a) * 8}
            y2={Math.sin(a) * 8}
            stroke="#E9E0D1"
            strokeWidth={1.8}
            strokeLinecap="round"
          />
        );
      })}
    </G>
  );
}
