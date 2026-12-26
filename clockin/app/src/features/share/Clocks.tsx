import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, Path, Text as SvgText, TextPath } from 'react-native-svg';
import { fonts } from '@/theme/tokens';
import { Label, STORY } from './base';
import { headline, linesOf, slicesOf, type CardInfo, type Slice } from './cards';
import { angleAt, arc, Ring } from './Ring';

/** Edge: a clock so big that only its right side fits, with the photo as its face */
export const DIAL = { x: -6, y: 336, face: 224, ring: 237, words: 278 };
const BIG = 268;

/** Every line starts with its own little clock, filled where it was in the day. */
export function MiniClocks({ card, ink, soft, mark }: { card: CardInfo; ink: string; soft: number; mark: ReactNode }) {
  const { lines, under } = linesOf(card);
  const size = lines.length > 2 ? 42 : 60;
  return (
    <View style={{ gap: 12 }}>
      <View style={{ marginBottom: 4 }}>{mark}</View>
      {lines.map((line, i) => (
        <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 13 }}>
          <Svg width={size} height={size}><Ring x={size / 2} y={size / 2} r={size * 0.39} width={size * 0.2} slices={line.slices} ink={ink} /></Svg>
          <View style={{ flex: 1 }}>
            <Label variant={lines.length > 2 ? 'subtitle' : 'title'} color={ink} numberOfLines={1}>{line.title}</Label>
            {!!line.detail && <Label variant="small" color={ink} numberOfLines={1} style={{ opacity: soft }}>{line.detail}</Label>}
          </View>
        </View>
      ))}
      {!!under && <Label variant="small" color={ink} numberOfLines={1} style={{ opacity: soft }}>{under}</Label>}
    </View>
  );
}

/** Where most of the time went, as an angle, so the clock can turn to it. Tasks near midnight count as close together. */
const facing = (slices: Slice[]) => {
  const pull = slices.map((s) => ({ a: angleAt(s.start + s.minutes / 2), weight: s.minutes || 1 }));
  return Math.atan2(pull.reduce((sum, p) => sum + Math.sin(p.a) * p.weight, 0), pull.reduce((sum, p) => sum + Math.cos(p.a) * p.weight, 0));
};
const cut = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text);

/** The words follow the rim, read from the top down. The clock is turned so the time you did it faces them. */
export function EdgeWords({ card, ink, soft }: { card: CardInfo; ink: string; soft: number }) {
  const { x, y, ring, words } = DIAL;
  const slices = slicesOf(card);
  const { big, title, small } = headline(card);
  const line = (id: string, r: number, size: number, text: string, opacity = 1) => (
    <>
      <Defs><Path id={id} d={arc(x, y, r, -1.12, 1.12)} /></Defs>
      <SvgText fill={ink} fillOpacity={opacity} fontFamily={fonts.bold} fontSize={size} textAnchor="middle">
        <TextPath href={`#${id}`} startOffset="50%">{text}</TextPath>
      </SvgText>
    </>
  );
  return (
    <Svg width={STORY.width} height={STORY.height} style={StyleSheet.absoluteFill}>
      <Ring x={x} y={y} r={ring} width={18} slices={slices} ink={ink} turn={-facing(slices)} ticks />
      {line('outer', words + 28, 25, cut(card.kind === 'day' ? `${big} ${title}` : title, 40))}
      {line('inner', words, 15, cut(card.kind === 'day' ? small : `${big} · ${small}`, 62), soft)}
    </Svg>
  );
}

/** The time it took, inside a ring that shows when in the day it was. */
export function DayRing({ card, ink, soft, mark, face, top }: { card: CardInfo; ink: string; soft: number; mark: ReactNode; face?: string; top?: ReactNode }) {
  const { big, title, small } = headline(card);
  return (
    <View style={{ alignItems: 'center' }}>
      {top}
      <View style={{ width: BIG, height: BIG, alignItems: 'center', justifyContent: 'center' }}>
        {face && <View style={{ position: 'absolute', width: BIG - 4, height: BIG - 4, borderRadius: BIG / 2, backgroundColor: face, opacity: 0.92 }} />}
        <Svg width={BIG} height={BIG} style={StyleSheet.absoluteFill}><Ring x={BIG / 2} y={BIG / 2} r={BIG / 2 - 28} width={20} slices={slicesOf(card)} ink={ink} ticks /></Svg>
        <Label color={ink} numberOfLines={1} adjustsFontSizeToFit style={{ width: BIG - 92, textAlign: 'center', fontFamily: fonts.extrabold, fontSize: 60, lineHeight: 70, letterSpacing: -2 }}>{big}</Label>
      </View>
      <Label variant="title" color={ink} numberOfLines={2} style={{ textAlign: 'center', marginTop: 10 }}>{title}</Label>
      <Label variant="small" color={ink} numberOfLines={2} style={{ textAlign: 'center', opacity: soft, marginTop: 3, marginBottom: 16 }}>{small}</Label>
      {mark}
    </View>
  );
}
