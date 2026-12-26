import { Circle, G, Line, Path } from 'react-native-svg';
import type { Slice } from './cards';

const TAU = Math.PI * 2;
/** Midnight at the top, noon at the bottom, like the clock in the app */
export const angleAt = (minute: number) => (minute / 1440) * TAU - Math.PI / 2;

export const point = (x: number, y: number, r: number, a: number) => `${(x + Math.cos(a) * r).toFixed(2)} ${(y + Math.sin(a) * r).toFixed(2)}`;
/** Part of a circle, clockwise */
export const arc = (x: number, y: number, r: number, from: number, to: number) =>
  `M${point(x, y, r, from)}A${r} ${r} 0 ${to - from > Math.PI ? 1 : 0} 1 ${point(x, y, r, to)}`;

type Props = { x: number; y: number; r: number; width: number; slices: Slice[]; ink: string; /** Turns the whole clock */ turn?: number; ticks?: boolean };

/** The whole day as a thin ring, with the time something took filled in. */
export function Ring({ x, y, r, width, slices, ink, turn = 0, ticks }: Props) {
  // Short tasks still show
  const least = (width * 0.6) / r;
  return (
    <G>
      <Circle cx={x} cy={y} r={r} fill="none" stroke={ink} strokeOpacity={0.22} strokeWidth={width} />
      {ticks &&
        Array.from({ length: 48 }, (_, i) => {
          const a = angleAt(i * 30) + turn;
          const from = r + width / 2 + 5;
          const [x1, y1] = point(x, y, from, a).split(' ');
          const [x2, y2] = point(x, y, from + (i % 12 === 0 ? 11 : i % 2 === 0 ? 7 : 4), a).split(' ');
          return <Line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={ink} strokeOpacity={i % 12 === 0 ? 1 : 0.5} strokeWidth={i % 12 === 0 ? 3 : 1.6} strokeLinecap="round" />;
        })}
      {slices.map((s, i) => {
        const from = angleAt(s.start) + turn;
        const sweep = Math.min(Math.max((s.minutes / 1440) * TAU, least), TAU - 0.001);
        return <Path key={i} d={arc(x, y, r, from, from + sweep)} fill="none" stroke={ink} strokeOpacity={s.faint ? 0.45 : 1} strokeWidth={width} strokeLinecap="butt" />;
      })}
    </G>
  );
}
