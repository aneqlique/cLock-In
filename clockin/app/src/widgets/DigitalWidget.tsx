import { Capsule, HStack, Image, ProgressView, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import { clipped, containerBackground, font, foregroundStyle, frame, labelsHidden, lineLimit, minimumScaleFactor, monospacedDigit, multilineTextAlignment, strikethrough, tint, widgetURL } from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';
import { NO_DIGITAL, type DigitalProps } from './data';

/** iOS: a ticking digital clock, with the current task below it and the list below or beside it. */
const Digital = (props: DigitalProps, env: WidgetEnvironment) => {
  'widget';
  const small = env.widgetFamily === 'systemSmall';
  const large = env.widgetFamily === 'systemLarge';
  const dark = env.colorScheme === 'dark';
  const paper = dark ? '#1A1B1D' : '#EAE6E0';
  const ink = dark ? '#EAE6E0' : '#1B1B1B';
  const quiet = dark ? '#A9AAAD' : '#5C5D60';
  const green = dark ? '#B9C092' : '#354024';
  const round = (size: number, color: string, weight: 'medium' | 'semibold' | 'bold' | 'heavy' = 'medium') => [
    font({ size, weight, design: 'rounded' as const }), foregroundStyle(color),
  ];

  if (!props.zero) {
    return (
      <VStack modifiers={[containerBackground(paper, 'widget'), widgetURL('clockin:///')]}>
        <Text modifiers={[...round(13, ink), multilineTextAlignment('center')]}>Open cLock-In to start the clock</Text>
      </VStack>
    );
  }

  const size = large ? 56 : 30;
  const main = props.items[0];
  const current = main && main.now ? main : undefined;
  const next = main && !main.now && !main.done ? main : undefined;

  const time = (
    <Text modifiers={[...round(size, ink, 'heavy'), monospacedDigit(), lineLimit(1), minimumScaleFactor(0.6), multilineTextAlignment('leading')]}>
      <Text>{props.before}</Text>
      <Text date={new Date(props.zero)} dateStyle="timer" />
      <Text modifiers={round(large ? 20 : 12, quiet, 'bold')}>{props.after ? ` ${props.after}` : ''}</Text>
    </Text>
  );
  const day = <Text modifiers={[...round(large ? 15 : 13, quiet, 'semibold'), lineLimit(1)]}>{props.day}</Text>;
  const task = (
    <VStack alignment="leading" spacing={3}>
      <Text modifiers={[...round(large ? 18 : 14, ink, 'bold'), lineLimit(1)]}>
        {current ? current.title : next ? next.title : props.total > 0 ? 'All done for today' : 'Nothing planned yet'}
      </Text>
      <Text modifiers={[...round(large ? 14 : 12, quiet), lineLimit(1)]}>
        {current ? `Until ${current.until}` : next ? `Next · ${next.time}` : props.total > 0 ? `${props.done} of ${props.total} tasks` : 'Tap to plan your day'}
      </Text>
      {current ? (
        // Cut to just the bar: iOS writes the time spent under it
        <ProgressView
          timerInterval={{ lower: new Date(props.from), upper: new Date(props.to) }}
          countsDown={false}
          modifiers={[tint(green), labelsHidden(), frame({ height: 6, alignment: 'top' }), clipped()]}
        />
      ) : null}
    </VStack>
  );
  // In the large size the first task is already shown above the list
  const items = large ? props.items.slice(current || next ? 1 : 0, 7) : props.items.slice(0, 5);
  const list = (
    <VStack alignment="leading" spacing={large ? 9 : 6} modifiers={[frame({ maxWidth: 1000, alignment: 'leading' })]}>
      {items.map((t, i) => (
        <HStack key={`${i}`} spacing={6}>
          <Image systemName={t.done ? 'checkmark.circle.fill' : t.now ? 'circle.inset.filled' : 'circle'} size={large ? 15 : 12} color={t.now ? green : t.done ? quiet : ink} />
          <Text modifiers={[...round(large ? 15 : 13, t.done ? quiet : ink, t.now ? 'bold' : 'medium'), strikethrough({ isActive: t.done, pattern: 'solid' }), lineLimit(1)]}>
            {t.title}
          </Text>
          <Spacer />
          {large ? <Text modifiers={[...round(13, quiet), lineLimit(1)]}>{t.time}</Text> : null}
        </HStack>
      ))}
      {props.items.length === 0 ? <Text modifiers={round(13, quiet)}>Nothing planned yet. Tap to add a task.</Text> : null}
    </VStack>
  );
  const page = [containerBackground(paper, 'widget'), widgetURL('clockin:///'), frame({ maxWidth: 1000, maxHeight: 1000, alignment: 'topLeading' as const })];

  if (small) {
    return (
      <VStack alignment="leading" spacing={0} modifiers={page}>
        {day}
        {time}
        <Spacer />
        {task}
      </VStack>
    );
  }
  if (large) {
    return (
      <VStack alignment="leading" spacing={0} modifiers={page}>
        {day}
        {time}
        {props.items.length ? <Spacer /> : null}
        {task}
        <Spacer />
        {props.items.length ? list : null}
        <Spacer />
      </VStack>
    );
  }
  return (
    <HStack spacing={14} modifiers={page}>
      <VStack alignment="leading" spacing={0} modifiers={[frame({ width: 138, alignment: 'leading' }), frame({ maxHeight: 1000, alignment: 'topLeading' })]}>
        {day}
        {time}
        <Spacer />
        {task}
      </VStack>
      <Capsule modifiers={[foregroundStyle(dark ? '#4A4B4F' : '#B9B3AA'), frame({ width: 1 })]} />
      {list}
    </HStack>
  );
};

export default createWidget('DigitalWidget', Digital, NO_DIGITAL);
