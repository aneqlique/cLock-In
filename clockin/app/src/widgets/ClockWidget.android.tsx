import { Box, Image, Text } from '@expo/ui/jetpack-compose';
import { background, cornerRadius, fillMaxSize, openURL, paddingAll } from '@expo/ui/jetpack-compose/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';
import { NO_CLOCK, type ClockProps } from './data';

/** Android: the cute clock with today's tasks. Widgets can't move a hand there, so it has none. */
const Clock = (props: ClockProps, env: WidgetEnvironment) => {
  'widget';
  const dark = env.colorScheme === 'dark';
  return (
    <Box contentAlignment="center" modifiers={[fillMaxSize(), background(dark ? '#1A1B1D' : '#EAE6E0'), cornerRadius(24), paddingAll(8), openURL('clockin:///')]}>
      {props.face ? (
        <Image source={{ uri: props.face }} contentScale="fit" contentDescription="Your day on the clock" modifiers={[fillMaxSize()]} />
      ) : (
        <Text color={dark ? '#EAE6E0' : '#1B1B1B'} style={{ fontSize: 14, textAlign: 'center' }}>Open cLock-In to see your clock</Text>
      )}
    </Box>
  );
};

export default createWidget('ClockWidget', Clock, NO_CLOCK);
