import { Capsule, Circle, Image, Spacer, Text, VStack, ZStack } from '@expo/ui/swift-ui';
import { aspectRatio, containerBackground, font, foregroundStyle, frame, multilineTextAlignment, resizable, rotationEffect, widgetAccentedRenderingMode, widgetURL } from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';
import { NO_CLOCK, type ClockProps } from './data';

/** iOS: the cute clock. The face is a picture made by the app, and the hand moves on top of it. */
const Clock = (props: ClockProps, env: WidgetEnvironment) => {
  'widget';
  const dark = env.colorScheme === 'dark';
  const size = env.widgetFamily === 'systemLarge' ? 312 : 142;
  // Tinted home screens drop all colors: use the dark face, with a light hand
  const accented = env.widgetRenderingMode === 'accented';
  const face = accented ? props.tinted : props.face;
  const hand = accented ? '#FFFFFF' : '#1B1B1B';
  const paper = dark ? '#1A1B1D' : '#EAE6E0';
  return (
    <ZStack modifiers={[containerBackground(paper, 'widget'), widgetURL('clockin:///')]}>
      {face ? (
        <Image uiImage={face} modifiers={[resizable(), widgetAccentedRenderingMode('accentedDesaturated'), aspectRatio({ contentMode: 'fit' }), frame({ width: size, height: size })]} />
      ) : (
        <Text modifiers={[font({ size: 13, design: 'rounded' }), foregroundStyle(dark ? '#EAE6E0' : '#1B1B1B'), multilineTextAlignment('center')]}>Open cLock-In to see your clock</Text>
      )}
      {face && props.minute >= 0 ? (
        <VStack spacing={0} modifiers={[frame({ width: size, height: size }), rotationEffect((props.minute / 1440) * 360)]}>
          <Capsule modifiers={[foregroundStyle(hand), frame({ width: size * 0.02, height: size * 0.17 })]} />
          <Circle modifiers={[foregroundStyle(hand), frame({ width: size * 0.045, height: size * 0.045 })]} />
          <Spacer />
        </VStack>
      ) : null}
    </ZStack>
  );
};

export default createWidget('ClockWidget', Clock, NO_CLOCK);
