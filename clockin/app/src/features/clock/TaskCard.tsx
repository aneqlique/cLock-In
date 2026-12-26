import { useRef, useState } from 'react';
import { View } from 'react-native';
import Swipeable, { SwipeDirection, type SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';
import { Badge, CircleButton, Icon } from '@/components/buttons';
import { CategoryChip } from '@/components/CategoryChip';
import { Panel } from '@/components/Panel';
import { Tap } from '@/components/Tap';
import { Text } from '@/components/Text';
import type { IconName } from '@/lib/categories';
import { formatRange } from '@/lib/dates';
import type { ClockTask } from '@/lib/tasks';
import { useCategories } from '@/state/data';
import { useUse24h } from '@/state/session';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

type Props = {
  task: ClockTask;
  current: boolean;
  onToggle: () => void;
  onEdit: () => void;
  onJournal: () => void;
  onDelete: () => void;
  onHide: () => void;
};

/** A task on the Clock tab. Swipe right to finish, left to delete; the ••• button offers the same without swiping. */
export function TaskCard({ task, current, onToggle, onEdit, onJournal, onDelete, onHide }: Props) {
  const { c, tint } = useTheme();
  const { byKey } = useCategories();
  const use24h = useUse24h();
  const swipe = useRef<SwipeableMethods>(null);
  const [menu, setMenu] = useState(false);
  const category = byKey(task.category);
  const color = tint(category.color);
  const { done, raw } = task;

  const fromMenu = (action: () => void) => () => {
    setMenu(false);
    action();
  };

  return (
    <Animated.View layout={LinearTransition.duration(200)}>
      <Swipeable
        ref={swipe}
        friction={1.6}
        leftThreshold={64}
        rightThreshold={64}
        dragOffsetFromLeft={16}
        dragOffsetFromRight={-16}
        containerStyle={{ borderRadius: radius.lg, borderCurve: 'continuous' }}
        renderLeftActions={() => (
          <SwipeAction side="left" icon={done ? 'undo' : 'check'} label={done ? 'Undo' : 'Done'} bg={c.sage} fg={c.onSage} />
        )}
        renderRightActions={() => <SwipeAction side="right" icon="delete-outline" label="Delete" bg={c.danger} fg={c.onDanger} />}
        onSwipeableWillOpen={(direction) => {
          swipe.current?.close();
          if (direction === SwipeDirection.RIGHT) onToggle();
          else onDelete();
        }}
      >
        <Panel
          tone="soft"
          padded={false}
          style={{ borderWidth: 1.5, borderColor: current ? c.accent : c.panelSoft, backgroundColor: c.panelSoft }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', padding: space.md, gap: space.md }}>
            <Tap
              haptic
              scaleTo={0.85}
              hitSlop={8}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: done }}
              accessibilityLabel={`${task.title}, ${done ? 'mark as not done' : 'mark as done'}`}
              onPress={onToggle}
              style={{
                width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center',
                backgroundColor: done ? c.accent : c.circle, borderWidth: 3, borderColor: done ? c.accent : color,
              }}
            >
              {done && <Icon name="check" size={22} color={c.onAccent} />}
            </Tap>

            <Tap
              scaleTo={0.98}
              accessibilityLabel={`${task.title}, ${formatRange(raw.timeRange, use24h)}`}
              accessibilityHint="Opens the task to edit it"
              onPress={onEdit}
              style={{ flex: 1, gap: 5, paddingVertical: 4, opacity: done ? 0.65 : 1 }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                <Text variant="subtitle" numberOfLines={1} style={[{ flexShrink: 1 }, done && { textDecorationLine: 'line-through' }]}>
                  {task.title}
                </Text>
                {current && <Badge label="NOW" />}
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: space.sm, rowGap: 5 }}>
                <CategoryChip category={category} />
                <Text variant="small" muted>{formatRange(raw.timeRange, use24h)}</Text>
                {!!raw.series && <Icon name="repeat" size={15} color={c.textMuted} />}
                {raw.alarm?.enabled && <Icon name="alarm" size={15} color={c.textMuted} />}
              </View>
              {!!raw.description && <Text variant="small" muted numberOfLines={1}>{raw.description}</Text>}
            </Tap>

            <CircleButton size={40} icon={menu ? 'close' : 'more-horiz'} label={menu ? 'Close menu' : `More for ${task.title}`} onPress={() => setMenu(!menu)} />
          </View>

          {menu && (
            <Animated.View entering={FadeIn.duration(160)} style={{ flexDirection: 'row', gap: space.sm, padding: space.md, paddingTop: 0 }}>
              {done ? (
                <MenuButton icon="auto-stories" label="Journal" onPress={fromMenu(onJournal)} />
              ) : (
                <MenuButton icon="edit" label="Edit" onPress={fromMenu(onEdit)} />
              )}
              {done && <MenuButton icon="visibility-off" label="Hide" onPress={fromMenu(onHide)} />}
              <MenuButton icon="delete-outline" label="Delete" color={c.danger} onPress={fromMenu(onDelete)} />
            </Animated.View>
          )}
        </Panel>
      </Swipeable>
    </Animated.View>
  );
}

function MenuButton({ icon, label, color, onPress }: { icon: IconName; label: string; color?: string; onPress: () => void }) {
  const { c } = useTheme();
  return (
    <Tap
      haptic
      accessibilityLabel={label}
      onPress={onPress}
      style={{
        flex: 1, minHeight: 46, borderRadius: 23, backgroundColor: c.circle, flexDirection: 'row',
        alignItems: 'center', justifyContent: 'center', gap: 6,
      }}
    >
      <Icon name={icon} size={17} color={color} />
      <Text variant="label" color={color}>{label}</Text>
    </Tap>
  );
}

function SwipeAction({ side, icon, label, bg, fg }: { side: 'left' | 'right'; icon: IconName; label: string; bg: string; fg: string }) {
  return (
    <View
      style={{
        width: 104, marginVertical: 3, borderRadius: radius.lg, borderCurve: 'continuous', backgroundColor: bg, alignItems: 'center', justifyContent: 'center', gap: 2,
        [side === 'left' ? 'marginRight' : 'marginLeft']: space.xs,
        [side === 'left' ? 'marginLeft' : 'marginRight']: 3,
      }}
    >
      <Icon name={icon} color={fg} />
      <Text variant="tiny" color={fg}>{label}</Text>
    </View>
  );
}
