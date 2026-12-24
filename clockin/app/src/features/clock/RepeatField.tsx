import { useState } from 'react';
import { View } from 'react-native';
import { Chip, CircleButton, Icon } from '@/components/buttons';
import { PickerSheet, Toggle } from '@/components/fields';
import { Panel } from '@/components/Panel';
import { Tap } from '@/components/Tap';
import { Text } from '@/components/Text';
import { WEEKDAYS, addDays, dateKey, formatDay, parseDateKey, startOfDay } from '@/lib/dates';
import { EVERY_DAY, WEEKDAY_DAYS, WEEKEND_DAYS, repeatLabel, sameDays } from '@/lib/series';
import type { RepeatRule } from '@/lib/types';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

const PRESETS = [
  { label: 'Every day', days: EVERY_DAY },
  { label: 'Weekdays', days: WEEKDAY_DAYS },
  { label: 'Weekends', days: WEEKEND_DAYS },
];

/** "Repeat" section of the task sheet. A null `value` means the task doesn't repeat. */
export function RepeatField({ value, day, onChange }: {
  value: RepeatRule | null;
  /** The day the task sits on; the end date can't be earlier. */
  day: Date;
  onChange: (rule: RepeatRule | null) => void;
}) {
  const { c } = useTheme();
  const [picking, setPicking] = useState(false);
  const first = startOfDay(day);
  const end = parseDateKey(value?.endDate);
  const setDays = (days: number[]) => value && onChange({ ...value, days });

  return (
    <Panel style={{ gap: space.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <Icon name="repeat" color={c.textMuted} />
        <View style={{ flex: 1 }}>
          <Text variant="subtitle">Repeat</Text>
          <Text variant="small" muted>
            {!value ? 'Add this task again on other days' : value.days.length ? repeatLabel(value.days) : 'Pick at least one day'}
          </Text>
        </View>
        <Toggle label="Repeat" value={!!value} onChange={(on) => onChange(on ? { days: EVERY_DAY, endDate: null } : null)} />
      </View>
      {value && (
        <>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {PRESETS.map((p) => (
              <Chip key={p.label} label={p.label} selected={sameDays(value.days, p.days)} onPress={() => setDays(p.days)} />
            ))}
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            {EVERY_DAY.map((d) => {
              const on = value.days.includes(d);
              return (
                <Tap
                  key={d}
                  haptic
                  scaleTo={0.88}
                  hitSlop={{ top: 4, bottom: 4, left: 2, right: 2 }}
                  accessibilityLabel={WEEKDAYS[d - 1]}
                  accessibilityState={{ selected: on }}
                  onPress={() => setDays(on ? value.days.filter((x) => x !== d) : [...value.days, d].sort())}
                  style={{
                    width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center',
                    backgroundColor: on ? c.accent : c.circle,
                  }}
                >
                  <Text variant="label" color={on ? c.onAccent : c.textMuted} maxFontSizeMultiplier={1.1}>
                    {WEEKDAYS[d - 1][0]}
                  </Text>
                </Tap>
              );
            })}
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 44 }}>
            <Text style={{ flex: 1 }}>{end ? `Until ${formatDay(end)}` : 'No end date'}</Text>
            {end && <CircleButton size={36} icon="close" label="Remove end date" onPress={() => onChange({ ...value, endDate: null })} />}
            <Chip label={end ? 'Change' : 'Set end'} onPress={() => setPicking(true)} />
          </View>
          <PickerSheet
            open={picking}
            title="Repeat until"
            mode="date"
            value={end && end >= first ? end : addDays(first, 30)}
            min={first}
            max={new Date(first.getFullYear() + 5, first.getMonth(), first.getDate())}
            onClose={() => setPicking(false)}
            onPick={(d) => onChange({ ...value, endDate: dateKey(d) })}
          />
        </>
      )}
    </Panel>
  );
}
