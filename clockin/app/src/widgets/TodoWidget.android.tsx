import { Column, Row, Spacer, Text } from '@expo/ui/jetpack-compose';
import { background, cornerRadius, fillMaxSize, fillMaxWidth, height, openURL, paddingAll, width } from '@expo/ui/jetpack-compose/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';
import { NO_TODO, type TodoProps } from './data';

/** Android: a sticky note with today's tasks. */
const Todo = (props: TodoProps, env: WidgetEnvironment) => {
  'widget';
  const dark = env.colorScheme === 'dark';
  const ink = dark ? '#EAE6E0' : '#1B1B1B';
  const quiet = dark ? '#A9AAAD' : '#6B6148';
  return (
    <Column modifiers={[fillMaxSize(), background(dark ? '#2B2721' : '#EFE7DA'), cornerRadius(24), paddingAll(16), openURL('clockin:///')]}>
      <Text color={ink} maxLines={1} style={{ fontSize: 15, fontWeight: '700' }}>
        {props.total > 0 ? `${props.day} · ${props.done}/${props.total} done` : props.day || 'To do'}
      </Text>
      <Spacer modifiers={[height(6)]} />
      {props.items.slice(0, 7).map((t, i) => (
        <Row key={`${i}`} modifiers={[fillMaxWidth(), height(24)]} verticalAlignment="center">
          <Text color={t.done ? quiet : ink} style={{ fontSize: 14 }}>{t.done ? '●' : '○'}</Text>
          <Spacer modifiers={[width(8)]} />
          <Text color={t.done ? quiet : ink} maxLines={1} style={{ fontSize: 14, textDecoration: t.done ? 'lineThrough' : 'none' }}>
            {`${t.title} · ${t.time}`}
          </Text>
        </Row>
      ))}
      {props.items.length === 0 ? <Text color={quiet} style={{ fontSize: 14 }}>Nothing planned yet. Tap to add a task.</Text> : null}
    </Column>
  );
};

export default createWidget('TodoWidget', Todo, NO_TODO);
