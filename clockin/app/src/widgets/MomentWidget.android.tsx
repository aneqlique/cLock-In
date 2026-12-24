import { Box, Column, Image, Text } from '@expo/ui/jetpack-compose';
import { background, cornerRadius, fillMaxSize, fillMaxWidth, openURL, padding, paddingAll } from '@expo/ui/jetpack-compose/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';
import { NO_MOMENT, type MomentProps } from './data';

/** Android: a friend's latest moment. */
const MomentView = (props: MomentProps, env: WidgetEnvironment) => {
  'widget';
  const dark = env.colorScheme === 'dark';
  if (!props.image) {
    return (
      <Box contentAlignment="center" modifiers={[fillMaxSize(), background(dark ? '#1A1B1D' : '#EAE6E0'), cornerRadius(24), paddingAll(16), openURL('clockin:///feed')]}>
        <Text color={dark ? '#EAE6E0' : '#1B1B1B'} style={{ fontSize: 14, textAlign: 'center' }}>Moments from friends show up here</Text>
      </Box>
    );
  }
  return (
    <Box contentAlignment="bottomStart" modifiers={[fillMaxSize(), background('#111111'), cornerRadius(24), openURL('clockin:///feed')]}>
      <Image source={{ uri: props.image }} contentScale="crop" contentDescription={`${props.name}: ${props.task}`} modifiers={[fillMaxSize()]} />
      <Column modifiers={[fillMaxWidth(), background('#000000A6'), padding(14, 8, 14, 10)]}>
        <Text color="#FFFFFF" maxLines={1} style={{ fontSize: 14, fontWeight: '700' }}>{props.note || props.task}</Text>
        <Text color="#FFFFFFCC" maxLines={1} style={{ fontSize: 12 }}>{`${props.name} · ${props.when}`}</Text>
      </Column>
    </Box>
  );
};

export default createWidget('MomentWidget', MomentView, NO_MOMENT);
