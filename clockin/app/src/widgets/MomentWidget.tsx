import { Image, Spacer, Text, VStack, ZStack } from '@expo/ui/swift-ui';
import { aspectRatio, background, clipped, clipShape, containerBackground, font, foregroundStyle, frame, lineLimit, multilineTextAlignment, padding, resizable, shapes, widgetAccentedRenderingMode, widgetURL } from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';
import { NO_MOMENT, type MomentProps } from './data';

/** iOS: a friend's latest moment, edge to edge. */
const MomentView = (props: MomentProps, env: WidgetEnvironment) => {
  'widget';
  const dark = env.colorScheme === 'dark';
  const large = env.widgetFamily === 'systemLarge';
  if (!props.image) {
    return (
      <VStack spacing={6} modifiers={[padding({ all: 14 }), containerBackground(dark ? '#1A1B1D' : '#EAE6E0', 'widget'), widgetURL('clockin:///feed')]}>
        <Image systemName="camera.fill" size={22} color={dark ? '#A9B183' : '#1B1B1B'} />
        <Text modifiers={[font({ size: 13, design: 'rounded' }), foregroundStyle(dark ? '#EAE6E0' : '#1B1B1B'), multilineTextAlignment('center')]}>Moments from friends show up here</Text>
      </VStack>
    );
  }
  // Tinted home screens turn the caption's dark box white, so it goes under the photo there
  if (env.widgetRenderingMode === 'accented') {
    return (
      <VStack alignment="leading" spacing={2} modifiers={[padding({ all: 12 }), containerBackground('#111111', 'widget'), widgetURL('clockin:///feed')]}>
        <Image uiImage={props.image} modifiers={[resizable(), widgetAccentedRenderingMode('fullColor'), aspectRatio({ contentMode: 'fill' }), frame({ minWidth: 0, maxWidth: 1000, minHeight: 0, maxHeight: 1000 }), clipShape('roundedRectangle', 14)]} />
        <Text modifiers={[font({ size: large ? 17 : 13, weight: 'bold', design: 'rounded' }), foregroundStyle('#FFFFFF'), lineLimit(1)]}>{props.note || props.task}</Text>
        <Text modifiers={[font({ size: large ? 13 : 11, design: 'rounded' }), foregroundStyle('#FFFFFFCC'), lineLimit(1)]}>{`${props.name} · ${props.when}`}</Text>
      </VStack>
    );
  }
  return (
    <ZStack modifiers={[containerBackground('#111111', 'widget'), widgetURL('clockin:///feed')]}>
      <Image uiImage={props.image} modifiers={[resizable(), aspectRatio({ contentMode: 'fill' }), frame({ minWidth: 0, maxWidth: 1000, minHeight: 0, maxHeight: 1000 }), clipped()]} />
      <VStack alignment="leading" spacing={4} modifiers={[padding({ all: 12 }), frame({ maxWidth: 1000, maxHeight: 1000, alignment: 'bottomLeading' })]}>
        <Spacer />
        <VStack alignment="leading" spacing={1} modifiers={[padding({ horizontal: 10, vertical: 6 }), background('#000000A6', shapes.roundedRectangle({ cornerRadius: 14 }))]}>
          <Text modifiers={[font({ size: large ? 17 : 13, weight: 'bold', design: 'rounded' }), foregroundStyle('#FFFFFF'), lineLimit(1)]}>{props.note || props.task}</Text>
          <Text modifiers={[font({ size: large ? 13 : 11, design: 'rounded' }), foregroundStyle('#FFFFFFCC'), lineLimit(1)]}>{`${props.name} · ${props.when}`}</Text>
        </VStack>
      </VStack>
    </ZStack>
  );
};

export default createWidget('MomentWidget', MomentView, NO_MOMENT);
