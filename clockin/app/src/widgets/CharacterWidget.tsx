import { Button, HStack, Image, Link, Spacer, Text, VStack, ZStack } from '@expo/ui/swift-ui';
import { accessibilityLabel, aspectRatio, background, buttonStyle, containerBackground, font, foregroundStyle, frame, lineLimit, minimumScaleFactor, multilineTextAlignment, padding, resizable, shapes, widgetAccentedRenderingMode, widgetURL } from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';
import { NO_CHARACTER, type Buddy, type CharacterProps } from './data';

/**
 * iOS: you and your friends, dressed for what you're doing. One at a time or in a grid, depending
 * on how many there are. The arrow shows the next ones without opening the app.
 */
const CharacterView = (props: CharacterProps, env: WidgetEnvironment) => {
  'widget';
  const dark = env.colorScheme === 'dark';
  const small = env.widgetFamily === 'systemSmall';
  const large = env.widgetFamily === 'systemLarge';
  const accented = env.widgetRenderingMode === 'accented';
  const ink = accented ? '#FFFFFF' : dark ? '#EAE6E0' : '#1B1B1B';
  const quiet = accented ? '#FFFFFFB3' : dark ? '#A9AAAD' : '#5C5D60';
  const paper = containerBackground(dark ? '#1A1B1D' : '#EAE6E0', 'widget');

  if (!props.people.length) {
    return (
      <Text modifiers={[font({ size: 13, weight: 'bold', design: 'rounded' }), foregroundStyle(ink), multilineTextAlignment('center'), padding({ all: 14 }), paper, widgetURL('clockin:///')]}>
        Open cLock-In to see your character
      </Text>
    );
  }

  const perPage = large ? 9 : small && props.people.length < 5 ? 1 : 4;
  const pages = Math.ceil(props.people.length / perPage);
  const page = props.page % pages;
  const shown = props.people.slice(page * perPage, (page + 1) * perPage);
  const alone = shown.length === 1;
  const columns = alone ? 1 : !small && !large ? 4 : shown.length > 4 ? 3 : 2;
  const rows: Buddy[][] = [];
  for (let i = 0; i < shown.length; i += columns) rows.push(shown.slice(i, i + columns));

  const tiny = small && !alone;
  const nameSize = alone ? (large ? 20 : 14) : tiny ? 11 : 13;
  const fill = frame({ maxWidth: 1000, maxHeight: 1000 });
  const text = (value: string, size: number, color: string, bold: boolean) => (
    <Text modifiers={[font({ size, weight: bold ? 'bold' : 'medium', design: 'rounded' }), foregroundStyle(color), lineLimit(1), minimumScaleFactor(0.75)]}>{value}</Text>
  );
  const person = (p: Buddy) => (
    <VStack spacing={alone ? 3 : 1} modifiers={[fill, accessibilityLabel(`${p.name || 'You'}, ${p.label}`)]}>
      <Image uiImage={p.image} modifiers={[resizable(), widgetAccentedRenderingMode('fullColor'), aspectRatio({ contentMode: 'fit' }), fill]} />
      {alone && !p.name ? text(p.label, nameSize, ink, true) : text(p.name || 'You', nameSize, ink, true)}
      {alone && !p.name ? null : text(p.label, tiny ? 9 : nameSize - 2, quiet, false)}
    </VStack>
  );
  const arrow = (size: number) => (
    <Button target="next" onPress={() => ({ page: props.page + 1 })} modifiers={[buttonStyle('plain'), accessibilityLabel('Show more friends')]}>
      <Image systemName="chevron.right" size={size * 0.42} color={accented ? '#FFFFFF' : dark ? '#1B1B1B' : '#EAE6E0'} modifiers={[frame({ width: size, height: size }), background(accented ? '#FFFFFF40' : dark ? '#EAE6E0' : '#111111', shapes.circle())]} />
    </Button>
  );
  const grid = (
    <VStack spacing={large ? 10 : 4} modifiers={[fill]}>
      {rows.map((row, r) => (
        <HStack key={`${r}`} spacing={4} modifiers={[fill]}>
          {row.map((p, i) => (small ? <VStack key={`${i}`} modifiers={[fill]}>{person(p)}</VStack> : <Link key={`${i}`} destination={p.link}>{person(p)}</Link>))}
          {/* Keeps the last row in line with the others */}
          {Array.from({ length: rows.length > 1 ? columns - row.length : 0 }, (_, i) => <Spacer key={`empty-${i}`} modifiers={[fill]} />)}
        </HStack>
      ))}
    </VStack>
  );

  // A small widget opens one page wherever it's tapped, except on the arrow
  const link = widgetURL(alone ? shown[0].link : 'clockin:///feed');
  if (small) {
    return (
      <ZStack alignment={alone ? 'bottomTrailing' : 'center'} modifiers={[padding({ all: alone ? 10 : 8 }), paper, link]}>
        {grid}
        {pages > 1 ? arrow(alone ? 30 : 26) : null}
      </ZStack>
    );
  }
  if (!large) {
    return (
      <HStack spacing={6} modifiers={[padding({ horizontal: 12, vertical: 12 }), paper, link]}>
        {grid}
        {pages > 1 ? arrow(28) : null}
      </HStack>
    );
  }
  return (
    <VStack spacing={8} modifiers={[padding({ all: 16 }), paper, link]}>
      {grid}
      {props.people.length > 1 ? (
        <HStack>
          {text(props.when ? `Checked at ${props.when}` : '', 12, quiet, false)}
          <Spacer />
          {pages > 1 ? arrow(32) : null}
        </HStack>
      ) : null}
    </VStack>
  );
};

export default createWidget('CharacterWidget', CharacterView, NO_CHARACTER);
