import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Icon } from '@/components/buttons';
import { ArrowButton, PickerSheet } from '@/components/fields';
import { Panel } from '@/components/Panel';
import { Photo } from '@/components/photos/Photo';
import { Tap } from '@/components/Tap';
import { Text } from '@/components/Text';
import { categoryIcon } from '@/lib/categories';
import { MONTHS_LONG, dateKey, formatDay, isSameDay, isoWeekday, startOfDay } from '@/lib/dates';
import { thumbnail } from '@/lib/images';
import type { Task } from '@/lib/types';
import { useCategories } from '@/state/data';
import { useTheme } from '@/theme/ThemeProvider';
import { palette, space } from '@/theme/tokens';

const EARLIEST = new Date(2020, 0, 1);
const TILE_RATIO = 0.86;
const monthOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1);

type Props = {
  today: Date;
  selected: Date;
  onSelect: (day: Date) => void;
  /** Finished tasks by dateKey, newest first */
  byDay: Map<string, Task[]>;
};

/** A month of the Journal: each day shows its latest photo, or its category when it has none. */
export function MonthCalendar({ today, selected, onSelect, byDay }: Props) {
  const [month, setMonth] = useState(() => monthOf(selected));
  const [picking, setPicking] = useState(false);
  const move = (by: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + by, 1));

  // Follow a day picked with "Today" or the date picker
  const selectedKey = dateKey(selected);
  useEffect(() => {
    setMonth(monthOf(selected));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedKey]);

  const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const days = Array.from({ length: count }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1));
  const cells: (Date | null)[] = [...Array(isoWeekday(month) - 1).fill(null), ...days];
  while (cells.length % 7) cells.push(null);
  const lists = days.map((d) => byDay.get(dateKey(d))?.length ?? 0);
  const entries = lists.reduce((sum, n) => sum + n, 0);
  const journaled = lists.filter(Boolean).length;
  const title = `${MONTHS_LONG[month.getMonth()]} ${month.getFullYear()}`;

  return (
    <Panel padded={false} style={{ padding: space.md, gap: space.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs, paddingLeft: space.xs }}>
        <Tap accessibilityLabel={`${title}, pick another date`} onPress={() => setPicking(true)} style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text variant="subtitle">{title}</Text>
            <Icon name="expand-more" size={20} />
          </View>
          <Text variant="small" muted>
            {entries ? `${entries} ${entries === 1 ? 'entry' : 'entries'} on ${journaled} ${journaled === 1 ? 'day' : 'days'}` : 'No entries this month'}
          </Text>
        </Tap>
        <ArrowButton dir="left" label="Previous month" disabled={month <= EARLIEST} onPress={() => move(-1)} />
        <ArrowButton dir="right" label="Next month" disabled={month >= monthOf(today)} onPress={() => move(1)} />
      </View>
      <View style={{ flexDirection: 'row' }}>
        {Array.from('MTWTFSS', (letter, i) => (
          <Text key={i} variant="tiny" muted center style={{ flex: 1 }}>{letter}</Text>
        ))}
      </View>
      <View style={{ gap: 5 }}>
        {Array.from({ length: cells.length / 7 }, (_, row) => (
          <View key={row} style={{ flexDirection: 'row', gap: 5 }}>
            {cells.slice(row * 7, row * 7 + 7).map((day, i) =>
              day ? (
                <DayTile
                  key={dateKey(day)}
                  day={day}
                  tasks={byDay.get(dateKey(day)) ?? []}
                  selected={isSameDay(day, selected)}
                  today={isSameDay(day, today)}
                  future={day > startOfDay(today)}
                  onPress={() => onSelect(day)}
                />
              ) : (
                <View key={`empty-${i}`} style={{ flex: 1, aspectRatio: TILE_RATIO, padding: 4 }} />
              )
            )}
          </View>
        ))}
      </View>
      <PickerSheet title="Go to a date" mode="date" open={picking} value={selected} min={EARLIEST} max={today} onClose={() => setPicking(false)} onPick={onSelect} />
    </Panel>
  );
}

function DayTile({ day, tasks, selected, today, future, onPress }: {
  day: Date; tasks: Task[]; selected: boolean; today: boolean; future: boolean; onPress: () => void;
}) {
  const { c, tint, onTint } = useTheme();
  const { byKey } = useCategories();
  const photo = tasks.find((t) => t.images?.length)?.images[0];
  const category = tasks.length ? byKey(tasks[0].category) : null;
  return (
    <Tap
      haptic
      scaleTo={0.92}
      disabled={future}
      accessibilityLabel={`${formatDay(day)}${tasks.length ? `, ${tasks.length} ${tasks.length === 1 ? 'entry' : 'entries'}` : ''}`}
      accessibilityState={{ selected, disabled: future }}
      onPress={onPress}
      style={{ flex: 1, aspectRatio: TILE_RATIO, padding: 2, borderRadius: 16, borderCurve: 'continuous', borderWidth: 2, borderColor: selected ? c.accent : 'transparent' }}
    >
      <View
        style={{
          flex: 1, borderRadius: 11, borderCurve: 'continuous', overflow: 'hidden', alignItems: 'center', justifyContent: 'center', gap: 1,
          backgroundColor: category ? tint(category.color) : future ? 'transparent' : c.circle,
        }}
      >
        {photo ? (
          <>
            <Photo uri={thumbnail(photo, 200)} style={{ position: 'absolute', inset: 0 }} />
            <View style={{ position: 'absolute', left: 3, top: 3, minWidth: 20, paddingHorizontal: 4, borderRadius: 8, backgroundColor: '#00000099' }}>
              <Text variant="tiny" center color="#FFFFFF" maxFontSizeMultiplier={1.1}>{day.getDate()}</Text>
            </View>
          </>
        ) : (
          <>
            <Text variant={today ? 'subtitle' : 'small'} color={category ? onTint(category.color) : future ? c.outline : today ? c.text : c.textMuted} maxFontSizeMultiplier={1.1}>
              {day.getDate()}
            </Text>
            {category && tasks.length === 1 && <Icon name={categoryIcon(category.icon)} size={13} color={onTint(category.color)} />}
          </>
        )}
        {tasks.length > 1 && (
          <View style={{ minWidth: 18, paddingHorizontal: 4, borderRadius: 8, backgroundColor: photo ? c.sand : '#FFFFFF80', ...(photo && { position: 'absolute', right: 3, bottom: 3 }) }}>
            <Text variant="tiny" center color={palette.ink} maxFontSizeMultiplier={1.1}>{tasks.length}</Text>
          </View>
        )}
      </View>
    </Tap>
  );
}
