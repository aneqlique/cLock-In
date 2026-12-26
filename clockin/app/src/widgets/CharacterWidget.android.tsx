import { Box, Column, Image, Row, Text } from '@expo/ui/jetpack-compose';
import { background, clickable, cornerRadius, fillMaxSize, openURL, padding, paddingAll, size } from '@expo/ui/jetpack-compose/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';
import { NO_CHARACTER, type Buddy, type CharacterProps } from './data';

/**
 * Android: you and your friends, dressed for what you're doing. One at a time, or two by two once
 * there are enough. Android doesn't tell a widget its size, so the grid fits the smallest one.
 */
const CharacterView = (props: CharacterProps, env: WidgetEnvironment) => {
  'widget';
  const dark = env.colorScheme === 'dark';
  const ink = dark ? '#EAE6E0' : '#1B1B1B';
  const quiet = dark ? '#A9AAAD' : '#5C5D60';
  const paper = dark ? '#1A1B1D' : '#EAE6E0';

  if (!props.people.length) {
    return (
      <Box contentAlignment="center" modifiers={[fillMaxSize(), background(paper), cornerRadius(24), paddingAll(16), openURL('clockin:///')]}>
        <Text color={ink} style={{ fontSize: 14, textAlign: 'center' }}>Open cLock-In to see your character</Text>
      </Box>
    );
  }

  const perPage = props.people.length < 5 ? 1 : 4;
  const pages = Math.ceil(props.people.length / perPage);
  const page = props.page % pages;
  const shown = props.people.slice(page * perPage, (page + 1) * perPage);
  const arrow = (side: number) => (
    <Box contentAlignment="center" modifiers={[size(side, side), background(ink), cornerRadius(side / 2), clickable(() => ({ page: props.page + 1 }))]}>
      <Text color={paper} style={{ fontSize: 16, fontWeight: '700', textAlign: 'center' }}>›</Text>
    </Box>
  );

  if (perPage === 1) {
    const one = shown[0];
    // The picture leaves room for the words: a weight would push them out
    return (
      <Box contentAlignment="bottomEnd" modifiers={[fillMaxSize(), background(paper), cornerRadius(24), paddingAll(10), openURL(one.link)]}>
        <Box contentAlignment="bottomCenter" modifiers={[fillMaxSize()]}>
          <Image source={{ uri: one.image }} contentScale="fit" contentDescription={`${one.name || 'You'}, ${one.label}`} modifiers={[fillMaxSize(), padding(0, 0, 0, one.name ? 38 : 24)]} />
          <Column horizontalAlignment="center">
            <Text color={ink} maxLines={1} style={{ fontSize: 14, fontWeight: '700', textAlign: 'center' }}>{one.name || one.label}</Text>
            {one.name ? <Text color={quiet} maxLines={1} style={{ fontSize: 12, textAlign: 'center' }}>{one.label}</Text> : null}
          </Column>
        </Box>
        {pages > 1 ? arrow(30) : null}
      </Box>
    );
  }

  const cell = 78;
  const rows: Buddy[][] = [];
  for (let i = 0; i < shown.length; i += 2) rows.push(shown.slice(i, i + 2));
  return (
    <Box contentAlignment="center" modifiers={[fillMaxSize(), background(paper), cornerRadius(24), openURL('clockin:///feed')]}>
      <Column horizontalAlignment="center">
        {rows.map((row, r) => (
          <Row key={`${r}`} modifiers={[padding(0, r ? 14 : 0, 0, 0)]}>
            {row.map((p, i) => (
              <Column key={`${i}`} modifiers={[size(cell, 76), openURL(p.link)]} horizontalAlignment="center" verticalArrangement="center">
                <Image source={{ uri: p.image }} contentScale="fit" contentDescription={`${p.name || 'You'}, ${p.label}`} modifiers={[size(cell, 48)]} />
                <Text color={ink} maxLines={1} style={{ fontSize: 11, fontWeight: '700', textAlign: 'center' }}>{p.name || 'You'}</Text>
                <Text color={quiet} maxLines={1} style={{ fontSize: 9, textAlign: 'center' }}>{p.label}</Text>
              </Column>
            ))}
          </Row>
        ))}
      </Column>
      {pages > 1 ? arrow(26) : null}
    </Box>
  );
};

export default createWidget('CharacterWidget', CharacterView, NO_CHARACTER);
