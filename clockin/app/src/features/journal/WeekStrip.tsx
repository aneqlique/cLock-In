import { useEffect, useRef, useState } from 'react';
import { FlatList, View } from 'react-native';
import { ArrowButton } from '@/components/fields';
import { Panel } from '@/components/Panel';
import { Tap } from '@/components/Tap';
import { Text } from '@/components/Text';
import { MONTHS, MONTHS_LONG, addDays, dateKey, formatDay, isSameDay, isoWeekday, startOfDay } from '@/lib/dates';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

const EARLIEST = new Date(2020, 0, 6); // a Monday
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

const weekStart = (d: Date) => addDays(d, 1 - isoWeekday(d));
// Rounded, because a week with a clock change isn't exactly 7 × 24 hours
const weeksBetween = (from: Date, to: Date) => Math.round((to.getTime() - from.getTime()) / WEEK_MS);

function weekTitle(start: Date): string {
  const end = addDays(start, 6);
  if (start.getMonth() === end.getMonth()) return `${MONTHS_LONG[start.getMonth()]} ${start.getFullYear()}`;
  const year = start.getFullYear() === end.getFullYear() ? '' : ` ${start.getFullYear()}`;
  return `${MONTHS[start.getMonth()]}${year} – ${MONTHS[end.getMonth()]} ${end.getFullYear()}`;
}

type Props = {
  today: Date;
  selected: Date;
  onSelect: (day: Date) => void;
  /** dateKeys that get a dot */
  marked: Set<string>;
};

/** Month title with arrows and a swipeable Mon–Sun week. Future days are disabled. */
export function WeekStrip({ today, selected, onSelect, marked }: Props) {
  const list = useRef<FlatList<number>>(null);
  const [width, setWidth] = useState(0);
  const thisWeek = weekStart(today);
  const count = weeksBetween(EARLIEST, thisWeek) + 1;
  // Page 0 is this week; higher pages go back in time
  const target = Math.min(count - 1, Math.max(0, weeksBetween(weekStart(selected), thisWeek)));
  const [page, setPage] = useState(target);
  const pageRef = useRef(page);

  const go = (next: number) => {
    const distance = Math.abs(next - pageRef.current);
    pageRef.current = next;
    setPage(next);
    if (width) list.current?.scrollToOffset({ offset: next * width, animated: distance <= 4 });
  };

  // Follow a day picked in the calendar or with "Today"
  const selectedKey = dateKey(selected);
  useEffect(() => {
    if (target !== pageRef.current) go(target);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedKey]);

  return (
    <Panel padded={false} style={{ paddingVertical: space.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs, paddingHorizontal: space.lg, marginBottom: space.sm }}>
        <Text variant="subtitle" style={{ flex: 1 }}>{weekTitle(addDays(thisWeek, -7 * page))}</Text>
        <ArrowButton dir="left" label="Previous week" disabled={page >= count - 1} onPress={() => go(page + 1)} />
        <ArrowButton dir="right" label="Next week" disabled={page === 0} onPress={() => go(page - 1)} />
      </View>
      <View style={{ height: 78 }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {width > 0 && (
          <FlatList
            ref={list}
            horizontal
            inverted
            pagingEnabled
            data={Array.from({ length: count }, (_, i) => i)}
            keyExtractor={String}
            initialScrollIndex={page}
            getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
            initialNumToRender={1}
            maxToRenderPerBatch={3}
            windowSize={3}
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={(e) => {
              const next = Math.min(count - 1, Math.max(0, Math.round(e.nativeEvent.contentOffset.x / width)));
              pageRef.current = next;
              setPage(next);
            }}
            extraData={[selected, marked, today]}
            renderItem={({ item }) => {
              const start = addDays(thisWeek, -7 * item);
              return (
                <View style={{ width, flexDirection: 'row', paddingHorizontal: space.sm }}>
                  {Array.from({ length: 7 }, (_, i) => {
                    const day = addDays(start, i);
                    return (
                      <DayCell
                        key={i}
                        day={day}
                        selected={isSameDay(day, selected)}
                        today={isSameDay(day, today)}
                        future={day > startOfDay(today)}
                        marked={marked.has(dateKey(day))}
                        onPress={() => onSelect(day)}
                      />
                    );
                  })}
                </View>
              );
            }}
          />
        )}
      </View>
    </Panel>
  );
}

function DayCell({ day, selected, today, future, marked, onPress }: {
  day: Date; selected: boolean; today: boolean; future: boolean; marked: boolean; onPress: () => void;
}) {
  const { c } = useTheme();
  const fg = selected ? c.onAccent : c.text;
  return (
    <Tap
      haptic
      disabled={future}
      accessibilityLabel={`${formatDay(day)}${marked ? ', has entries' : ''}`}
      accessibilityState={{ selected, disabled: future }}
      onPress={onPress}
      style={{
        flex: 1, marginHorizontal: 3, borderRadius: radius.md, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center', gap: 2,
        backgroundColor: selected ? c.accent : c.circle, borderWidth: 1.5, borderColor: selected || today ? c.accent : 'transparent',
      }}
    >
      <Text variant="tiny" color={selected ? c.onAccentMuted : c.textMuted}>{'MTWTFSS'[isoWeekday(day) - 1]}</Text>
      <Text variant="subtitle" color={fg}>{day.getDate()}</Text>
      <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: marked ? (selected ? c.sand : c.sage) : 'transparent' }} />
    </Tap>
  );
}
