import { HStack, Image, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import { containerBackground, font, foregroundStyle, frame, lineLimit, strikethrough, widgetURL } from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';
import { NO_TODO, type TodoProps } from './data';

/** iOS: a sticky note with today's tasks. Widgets can't use values from outside the function. */
const Todo = (props: TodoProps, env: WidgetEnvironment) => {
  'widget';
  const small = env.widgetFamily === 'systemSmall';
  const dark = env.colorScheme === 'dark';
  const paper = dark ? '#2B2721' : '#EFE7DA';
  const ink = dark ? '#EAE6E0' : '#1B1B1B';
  const quiet = dark ? '#A9AAAD' : '#6B6148';
  const items = props.items.slice(0, env.widgetFamily === 'systemLarge' ? 10 : 4);
  return (
    <VStack alignment="leading" spacing={small ? 5 : 6} modifiers={[containerBackground(paper, 'widget'), widgetURL('clockin:///'), frame({ maxWidth: 1000, maxHeight: 1000, alignment: 'topLeading' })]}>
      <HStack>
        <Text modifiers={[font({ size: small ? 13 : 15, weight: 'bold', design: 'rounded' }), foregroundStyle(ink)]}>{props.day || 'To do'}</Text>
        <Spacer />
        {props.total > 0 ? (
          <Text modifiers={[font({ size: 12, weight: 'semibold', design: 'rounded' }), foregroundStyle(quiet)]}>{`${props.done}/${props.total}`}</Text>
        ) : null}
      </HStack>
      {items.map((t, i) => (
        <HStack key={`${i}`} spacing={6}>
          <Image systemName={t.done ? 'checkmark.circle.fill' : t.now ? 'circle.inset.filled' : 'circle'} size={small ? 13 : 15} color={t.done ? quiet : ink} />
          <Text modifiers={[font({ size: small ? 13 : 15, weight: t.now ? 'bold' : 'medium', design: 'rounded' }), foregroundStyle(t.done ? quiet : ink), strikethrough({ isActive: t.done, pattern: 'solid' }), lineLimit(1)]}>
            {t.title}
          </Text>
          <Spacer />
          {small ? null : <Text modifiers={[font({ size: 12, design: 'rounded' }), foregroundStyle(quiet), lineLimit(1)]}>{t.now ? 'Now' : t.time}</Text>}
        </HStack>
      ))}
      {items.length === 0 ? (
        <Text modifiers={[font({ size: 13, design: 'rounded' }), foregroundStyle(quiet)]}>Nothing planned yet. Tap to add a task.</Text>
      ) : null}
      <Spacer />
    </VStack>
  );
};

export default createWidget('TodoWidget', Todo, NO_TODO);
