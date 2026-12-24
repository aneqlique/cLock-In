import { Box, Image, Text } from '@expo/ui/jetpack-compose';
import { background, cornerRadius, fillMaxSize, openURL, padding, paddingAll } from '@expo/ui/jetpack-compose/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';
import { NO_CHARACTER, type CharacterProps } from './data';

/** Android: your character, dressed for the current task. */
const CharacterView = (props: CharacterProps, env: WidgetEnvironment) => {
  'widget';
  const dark = env.colorScheme === 'dark';
  const ink = dark ? '#EAE6E0' : '#1B1B1B';
  const paper = dark ? '#1A1B1D' : '#EAE6E0';
  if (!props.image) {
    return (
      <Box contentAlignment="center" modifiers={[fillMaxSize(), background(paper), cornerRadius(24), paddingAll(16), openURL('clockin:///')]}>
        <Text color={ink} style={{ fontSize: 14, textAlign: 'center' }}>Open cLock-In to see your character</Text>
      </Box>
    );
  }
  // The picture leaves room for the label: a weight would push the label out
  return (
    <Box contentAlignment="bottomCenter" modifiers={[fillMaxSize(), background(paper), cornerRadius(24), paddingAll(10), openURL('clockin:///')]}>
      <Image source={{ uri: props.image }} contentScale="fit" contentDescription="Your character" modifiers={[fillMaxSize(), padding(0, 0, 0, 24)]} />
      <Text color={ink} maxLines={1} style={{ fontSize: 14, fontWeight: '700', textAlign: 'center' }}>{props.label}</Text>
    </Box>
  );
};

export default createWidget('CharacterWidget', CharacterView, NO_CHARACTER);
