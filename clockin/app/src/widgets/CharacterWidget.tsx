import { Image, Text, VStack } from '@expo/ui/swift-ui';
import { aspectRatio, containerBackground, font, foregroundStyle, frame, lineLimit, minimumScaleFactor, multilineTextAlignment, padding, resizable, widgetAccentedRenderingMode, widgetURL } from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';
import { NO_CHARACTER, type CharacterProps } from './data';

/** iOS: your character, dressed for the current task. */
const CharacterView = (props: CharacterProps, env: WidgetEnvironment) => {
  'widget';
  const dark = env.colorScheme === 'dark';
  const large = env.widgetFamily === 'systemLarge';
  const accented = env.widgetRenderingMode === 'accented';
  const ink = accented ? '#FFFFFF' : dark ? '#EAE6E0' : '#1B1B1B';
  return (
    <VStack spacing={large ? 8 : 3} modifiers={[padding({ all: large ? 18 : 10 }), containerBackground(dark ? '#1A1B1D' : '#EAE6E0', 'widget'), widgetURL('clockin:///')]}>
      {props.image ? (
        <Image uiImage={props.image} modifiers={[resizable(), widgetAccentedRenderingMode('fullColor'), aspectRatio({ contentMode: 'fit' }), frame({ maxWidth: 1000, maxHeight: 1000 })]} />
      ) : null}
      <Text modifiers={[font({ size: large ? 20 : 13, weight: 'bold', design: 'rounded' }), foregroundStyle(ink), lineLimit(props.image ? 1 : 3), minimumScaleFactor(0.8), multilineTextAlignment('center')]}>
        {props.image ? props.label : 'Open cLock-In to see your character'}
      </Text>
    </VStack>
  );
};

export default createWidget('CharacterWidget', CharacterView, NO_CHARACTER);
