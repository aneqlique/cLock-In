import { useRef, type ReactNode, type Ref } from 'react';
import { Image, StyleSheet, View, type ViewInstance } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { Grain } from '@/components/Panel';
import { ClockFace } from '@/features/clock/Dial';
import { fonts } from '@/theme/tokens';
import { KindBadge, Label, STORY, Wordmark, type Backdrop, type Template } from './base';
import { factsOf, headline, slicesOf, type CardInfo, type Fact } from './cards';
import { DayRing, DIAL, EdgeWords, MiniClocks } from './Clocks';
import { Ring } from './Ring';

const EDGE = 28;
// Side: a tall frame for the photo, and a strip beside it for the words
const FRAME = { left: 20, top: 92, width: 262, height: 496 };

type Props = {
  card: CardInfo;
  template: Exclude<Template, 'card'>;
  sticker: boolean;
  backdrop: Backdrop;
  photo: string | null;
  character?: (width: number) => ReactNode;
  onPhotoLoad: () => void;
  onPhotoError: () => void;
  ref: Ref<ViewInstance>;
};

/** Templates with the words right on the picture. As a sticker, only the words, in the color you pick. */
export function Lines({ card, template, sticker, backdrop, photo, character, onPhotoLoad, onPhotoError, ref }: Props) {
  const clock = useRef<Svg>(null);
  const { fill } = backdrop;
  const ink = sticker ? fill : backdrop.ink;
  const hands = sticker ? (backdrop.dark ? '#FFFFFF' : '#2A2B2E') : fill;
  // Smaller words are softer on a story. On a sticker every word is solid, to stay clear on any photo.
  const soft = sticker ? 1 : 0.75;
  const mark = <Wordmark ink={ink} hands={hands} />;

  /** What fills the picture when there's no photo */
  const hero = (size: number) =>
    card.kind === 'day' ? (
      <View>
        <ClockFace ref={clock} size={size} tasks={card.tasks} />
        {character && <View style={{ position: 'absolute', right: -10, bottom: -14 }}>{character(64)}</View>}
      </View>
    ) : (
      character?.(size * 0.8) ?? <KindBadge category={card.items[0].category} size={size * 0.6} dark={backdrop.dark} />
    );
  const image = (style: object) => photo && <Image source={{ uri: photo }} resizeMode="cover" onLoad={onPhotoLoad} onError={onPhotoError} style={style} />;

  if (template === 'side') {
    return (
      <View ref={ref} collapsable={false} style={{ ...STORY, overflow: 'hidden', backgroundColor: sticker ? undefined : fill }}>
        {!sticker && <Grain opacity={0.6} />}
        <View style={{ position: 'absolute', left: EDGE, top: 48 }}>{mark}</View>
        {sticker ? (
          <View style={{ position: 'absolute', left: EDGE, bottom: 52 }}>{character?.(110)}</View>
        ) : (
          <View style={{ position: 'absolute', ...FRAME }}>
            <View style={{ flex: 1, borderRadius: 36, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: backdrop.panel }}>
              {photo ? image(StyleSheet.absoluteFill) : hero(224)}
            </View>
            {photo && character && <View style={{ position: 'absolute', left: -4, bottom: -18 }}>{character(96)}</View>}
          </View>
        )}
        <Strip groups={factsOf(card)} ink={ink} soft={soft} />
      </View>
    );
  }

  const someone = (size: number) => character?.(size) ?? (card.kind === 'tasks' && <KindBadge category={card.items[0].category} size={size * 0.75} dark={backdrop.dark} />);
  if (template === 'edge') {
    const { x, y, face } = DIAL;
    return (
      <View ref={ref} collapsable={false} style={{ ...STORY, overflow: 'hidden', backgroundColor: sticker ? undefined : fill }}>
        {!sticker && <Grain opacity={0.6} />}
        <View style={{ position: 'absolute', left: EDGE, top: 44 }}>{mark}</View>
        {!sticker && (
          <View style={{ position: 'absolute', left: x - face, top: y - face, width: face * 2, height: face * 2, borderRadius: face, overflow: 'hidden', backgroundColor: backdrop.panel }}>
            {/* Only the half that shows, so the middle of the photo stays in view */}
            {image({ position: 'absolute', left: face - x, top: 0, width: face + x, height: face * 2 })}
          </View>
        )}
        {(sticker || !photo) && <View style={{ position: 'absolute', left: 0, width: x + face, top: y - face, height: face * 2, alignItems: 'center', justifyContent: 'center' }}>{sticker ? character?.(130) : someone(170)}</View>}
        {!sticker && photo && character && <View style={{ position: 'absolute', left: 14, bottom: STORY.height - y - face - 6 }}>{character(96)}</View>}
        <EdgeWords card={card} ink={ink} soft={soft} />
      </View>
    );
  }

  const words = {
    list: () => <List rows={factsOf(card).flat()} ink={ink} mark={mark} />,
    big: () => <Big card={card} ink={ink} soft={soft} mark={mark} />,
    clocks: () => <MiniClocks card={card} ink={ink} soft={soft} mark={mark} />,
    ring: () => <DayRing card={card} ink={ink} soft={soft} mark={mark} face={sticker ? undefined : fill} top={photo || sticker ? undefined : someone(116)} />,
  }[template]();
  if (sticker) {
    return (
      <View ref={ref} collapsable={false} style={{ width: STORY.width, padding: EDGE, gap: 14 }}>
        <View style={{ alignSelf: template === 'ring' ? 'center' : 'flex-start' }}>{character?.(110)}</View>
        {words}
      </View>
    );
  }
  return (
    <View ref={ref} collapsable={false} style={{ ...STORY, overflow: 'hidden', backgroundColor: fill }}>
      {photo ? (
        <>
          {image({ position: 'absolute', left: 0, top: 0, width: STORY.width, height: 500 })}
          {/* The photo melts into the color, so the words are always easy to read */}
          <Svg width={STORY.width} height={STORY.height} style={StyleSheet.absoluteFill}>
            <Defs>
              <LinearGradient id="melt" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0.44" stopColor={fill} stopOpacity={0} />
                <Stop offset="0.66" stopColor={fill} stopOpacity={0.9} />
                <Stop offset="0.76" stopColor={fill} stopOpacity={1} />
              </LinearGradient>
            </Defs>
            <Rect width={STORY.width} height={STORY.height} fill="url(#melt)" />
          </Svg>
        </>
      ) : (
        <Grain opacity={0.6} />
      )}
      {!photo && template !== 'ring' && (
        <View style={{ position: 'absolute', top: 70, left: 0, right: 0, alignItems: 'center' }}>
          {template === 'clocks' ? (
            <View style={{ width: 290, height: 290, alignItems: 'center', justifyContent: 'center' }}>
              <Svg width={290} height={290} style={{ position: 'absolute' }}><Ring x={145} y={145} r={118} width={18} slices={slicesOf(card)} ink={ink} ticks /></Svg>
              {someone(145)}
            </View>
          ) : hero(290)}
        </View>
      )}
      <View style={{ position: 'absolute', left: EDGE, right: EDGE, bottom: 52 }}>
        {photo && character && <View style={{ position: 'absolute', right: -6, bottom: '100%', marginBottom: { list: -34, clocks: -34, big: -8, ring: -70 }[template] }}>{character(100)}</View>}
        {words}
      </View>
    </View>
  );
}

function List({ rows, ink, mark }: { rows: Fact[]; ink: string; mark: ReactNode }) {
  return (
    <View style={{ gap: 7 }}>
      <View style={{ marginBottom: 7 }}>{mark}</View>
      {rows.map(([label, value], i) => (
        <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Label variant="bodyStrong" color={ink} numberOfLines={1} style={{ flexShrink: 1 }}>{label}</Label>
          <View style={{ flexGrow: 1, flexBasis: 24, minWidth: 24, height: 3, flexDirection: 'row', gap: 5, overflow: 'hidden' }}>
            {Array.from({ length: 36 }, (_, dot) => <View key={dot} style={{ width: 3, height: 3, borderRadius: 1.5, flexShrink: 0, backgroundColor: ink, opacity: 0.6 }} />)}
          </View>
          <Label variant="bodyStrong" color={ink} numberOfLines={1} style={{ maxWidth: 190 }}>{value}</Label>
        </View>
      ))}
    </View>
  );
}

/** The words along the right edge, read from the bottom up. */
function Strip({ groups, ink, soft }: { groups: Fact[][]; ink: string; soft: number }) {
  const long = FRAME.height;
  const deep = 84;
  return (
    <View
      style={{
        position: 'absolute', width: long, height: deep, left: STORY.width - 18 - deep / 2 - long / 2, top: FRAME.top + long / 2 - deep / 2,
        transform: [{ rotate: '-90deg' }], flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 14,
      }}
    >
      {groups.filter((g) => g.length).map((group, i) => (
        <View key={i} style={{ flexShrink: i === 2 ? 0 : 1 }}>
          {group.slice(0, 3).map(([label, value], j) => (
            <View key={j} style={{ flexDirection: 'row', gap: 7 }}>
              <Label variant="bodyStrong" color={ink} numberOfLines={1} style={{ flexShrink: 1, opacity: soft }}>{label}</Label>
              <Label variant="bodyStrong" color={ink} numberOfLines={1} style={{ flexShrink: i === 0 ? 0 : 1 }}>{value}</Label>
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

function Big({ card, ink, soft, mark }: { card: CardInfo; ink: string; soft: number; mark: ReactNode }) {
  const { big, title, small } = headline(card);
  return (
    <View>
      <Label color={ink} numberOfLines={1} adjustsFontSizeToFit style={{ fontFamily: fonts.extrabold, fontSize: 76, lineHeight: 86, letterSpacing: -3 }}>{big}</Label>
      <Label variant="title" color={ink} numberOfLines={2}>{title}</Label>
      <Label variant="small" color={ink} numberOfLines={2} style={{ opacity: soft, marginTop: 4, marginBottom: 16 }}>{small}</Label>
      {mark}
    </View>
  );
}
