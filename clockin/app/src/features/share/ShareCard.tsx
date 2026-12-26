import { useRef, type Ref } from 'react';
import { Image, View, type ViewInstance } from 'react-native';
import type Svg from 'react-native-svg';
import { Grain } from '@/components/Panel';
import { PICTURES, RATIO } from '@/features/character/pictures';
import { ClockFace } from '@/features/clock/Dial';
import { outfitFor, type Outfit } from '@/lib/character';
import type { CharacterKind } from '@/lib/types';
import { tintOn } from '@/theme/tokens';
import { KindBadge, Label, STORY, Wordmark, type Backdrop, type Template } from './base';
import type { CardInfo } from './cards';
import { Lines } from './Lines';

const WIDTH = 304;
const MAX_ITEMS = 4;

type Props = {
  card: CardInfo;
  template: Template;
  /** Shows your 3D character */
  withCharacter: boolean;
  /** A full story, or just the card on nothing */
  sticker: boolean;
  backdrop: Backdrop;
  photo: string | null;
  kind: CharacterKind;
  onPhotoLoad: () => void;
  onPhotoError: () => void;
  ref: Ref<ViewInstance>;
};

/** The picture itself. It looks the same in light and dark mode and at any text size. */
export function ShareCard({ card, template, withCharacter, sticker, backdrop, photo, kind, onPhotoLoad, onPhotoError, ref }: Props) {
  const { fill, ink } = backdrop;
  const clock = useRef<Svg>(null);
  const outfit: Outfit = card.kind === 'day' ? (card.tasks.length && card.tasks.every((t) => t.done) ? 'party' : 'free') : outfitFor(card.items[0].category.key);
  // React Native's own Image: the one that can be drawn into a picture on Android
  const character = (width: number) => <Image source={PICTURES[kind][outfit].still} style={{ width, height: width * RATIO }} resizeMode="contain" />;

  if (template !== 'card') {
    return <Lines {...{ card, template, sticker, backdrop, photo, onPhotoLoad, onPhotoError, ref }} character={withCharacter ? character : undefined} />;
  }

  // More tasks need more room below the photo
  const count = card.kind === 'tasks' ? card.items.length : 0;
  const photoHeight = sticker ? 250 : count > 2 ? 230 : count > 1 ? 290 : 330;

  const top =
    card.kind === 'day' ? (
      <View>
        <ClockFace ref={clock} size={WIDTH} tasks={card.tasks} />
        {withCharacter && <View style={{ position: 'absolute', right: -24, bottom: -14 }}>{character(64)}</View>}
      </View>
    ) : photo ? (
      <View>
        <Image
          source={{ uri: photo }}
          resizeMode="cover"
          onLoad={onPhotoLoad}
          onError={onPhotoError}
          style={{ width: WIDTH, height: photoHeight, borderRadius: 36, backgroundColor: backdrop.panel }}
        />
        {withCharacter && <View style={{ position: 'absolute', right: -14, bottom: -14 }}>{character(96)}</View>}
      </View>
    ) : withCharacter ? (
      character(sticker ? 170 : 236)
    ) : (
      <KindBadge category={card.items[0].category} size={sticker ? 110 : 150} dark={backdrop.dark} />
    );

  const body = (
    <View style={{ alignItems: 'center', gap: 14 }}>
      {top}
      <View style={{ width: WIDTH, padding: 18, gap: 10, borderRadius: 30, backgroundColor: backdrop.panel }}>
        {card.kind === 'day' ? <DayText card={card} backdrop={backdrop} /> : <TaskText card={card} backdrop={backdrop} />}
      </View>
    </View>
  );

  if (sticker) {
    return (
      <View ref={ref} collapsable={false} style={{ width: STORY.width, alignItems: 'center', padding: 28 }}>
        {body}
      </View>
    );
  }
  return (
    <View ref={ref} collapsable={false} style={{ ...STORY, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', backgroundColor: fill }}>
      <Grain opacity={0.6} />
      <View style={{ marginBottom: 44 }}>{body}</View>
      <View style={{ position: 'absolute', bottom: 28 }}>
        <Wordmark ink={ink} hands={fill} />
      </View>
    </View>
  );
}

function TaskText({ card, backdrop }: { card: Extract<CardInfo, { kind: 'tasks' }>; backdrop: Backdrop }) {
  const { ink, dark } = backdrop;
  const shown = card.items.slice(0, card.items.length > MAX_ITEMS ? MAX_ITEMS - 1 : MAX_ITEMS);
  const more = card.items.length - shown.length;
  const single = card.items.length === 1;
  return (
    <>
      {!!card.caption && <Label variant="subtitle" color={ink} numberOfLines={2}>{card.caption}</Label>}
      {shown.map(({ title, category }, i) => {
        const size = single ? 46 : 30;
        return (
          <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <KindBadge category={category} size={size} dark={dark} />
            <View style={{ flex: 1 }}>
              <Label variant={single ? 'title' : 'bodyStrong'} color={ink} numberOfLines={single ? 2 : 1}>{title}</Label>
            </View>
          </View>
        );
      })}
      {more > 0 && <Label variant="label" color={ink}>and {more} more</Label>}
      <Label variant="small" color={ink} style={{ opacity: 0.75 }} numberOfLines={2}>{[card.when, card.place].filter(Boolean).join(' · ')}</Label>
    </>
  );
}

function DayText({ card, backdrop }: { card: Extract<CardInfo, { kind: 'day' }>; backdrop: Backdrop }) {
  const { ink, dark } = backdrop;
  const done = card.tasks.filter((t) => t.done).length;
  const total = card.tasks.length;
  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <Label variant="title" color={ink}>My day</Label>
        <Label variant="small" color={ink} style={{ opacity: 0.75 }}>{card.when}</Label>
      </View>
      <View style={{ height: 10, borderRadius: 5, overflow: 'hidden', backgroundColor: `${ink}26` }}>
        <View style={{ height: 10, borderRadius: 5, width: `${total ? (done / total) * 100 : 0}%`, backgroundColor: tintOn(dark, 2).fill }} />
      </View>
      <Label variant="label" color={ink}>{done} of {total} done</Label>
    </>
  );
}
