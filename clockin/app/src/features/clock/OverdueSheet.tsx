import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Button, CircleButton, Icon } from '@/components/buttons';
import { Panel } from '@/components/Panel';
import { Sheet } from '@/components/Sheet';
import { Text } from '@/components/Text';
import { categoryIcon } from '@/lib/categories';
import { formatDay, formatRange, isSameDay } from '@/lib/dates';
import { canAskForReminders, requestReminderPermission } from '@/lib/notifications';
import type { ClockTask } from '@/lib/tasks';
import { useCategories } from '@/state/data';
import { useUse24h } from '@/state/session';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

/** Asks about tasks whose time is over. Closing it means "not yet" for what's left. */
export function OverdueSheet({ tasks, visible, now, onDone, onSkip, onClose, onAllowed }: {
  tasks: ClockTask[]; visible: boolean; now: Date;
  onDone: (task: ClockTask) => void; onSkip: (task: ClockTask) => void; onClose: () => void;
  /** Notifications were just turned on */
  onAllowed: () => void;
}) {
  const { tint, onTint } = useTheme();
  const { byKey } = useCategories();
  const use24h = useUse24h();
  const [offer, setOffer] = useState(false);
  useEffect(() => {
    if (visible) canAskForReminders().then(setOffer);
  }, [visible]);
  const [last, setLast] = useState(tasks); // keeps the content while the sheet slides away
  if (tasks.length && tasks !== last) setLast(tasks);
  const shown = tasks.length ? tasks : last;
  const one = shown.length === 1;

  return (
    <Sheet visible={visible} onClose={onClose} title={one ? 'Did you finish this?' : 'Did you finish these?'} size="fit">
      {shown.map((t) => {
        const category = byKey(t.category);
        return (
          <Panel key={t.id} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg }}>
            <View style={{ width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: tint(category.color) }}>
              <Icon name={categoryIcon(category.icon)} size={21} color={onTint(category.color)} />
            </View>
            <View style={{ flex: 1 }}>
              <Text variant="subtitle" numberOfLines={2}>{t.title}</Text>
              <Text variant="small" muted numberOfLines={1}>
                {[!isSameDay(t.start, now) && formatDay(t.start), formatRange(t.raw.timeRange, use24h)].filter(Boolean).join(' · ')}
              </Text>
            </View>
            <CircleButton icon="close" label={`${t.title}, not yet`} onPress={() => onSkip(t)} />
            <CircleButton icon="check" label={`${t.title}, done`} active onPress={() => onDone(t)} />
          </Panel>
        );
      })}
      {offer && (
        <Button
          label="Notify me when a task ends"
          icon="notifications-none"
          variant="secondary"
          onPress={async () => {
            setOffer(false);
            if (await requestReminderPermission()) onAllowed();
          }}
        />
      )}
      <Text variant="small" muted center style={{ paddingTop: space.sm }}>{`Not yet? ${one ? 'It stays' : 'They stay'} on your list.`}</Text>
    </Sheet>
  );
}
