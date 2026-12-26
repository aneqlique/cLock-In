import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { errorMessage } from '@/api';
import { CircleButton, Icon } from '@/components/buttons';
import { EmptyState, Skeleton } from '@/components/feedback';
import { ArrowButton } from '@/components/fields';
import { Panel } from '@/components/Panel';
import { HeaderPanel, Screen } from '@/components/Screen';
import { Tap } from '@/components/Tap';
import { Text } from '@/components/Text';
import { StepsPanel } from '@/features/health/StepsPanel';
import { categoryIcon } from '@/lib/categories';
import { MONTHS, addDays, formatDay, formatDuration, isSameDay, isoWeekday, startOfDay, weekStart } from '@/lib/dates';
import { weekInsights, type WeekInsights } from '@/lib/insights';
import { useCategories, useClockTasks, useNow } from '@/state/data';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

const PLOT_HEIGHT = 120;

/** "Dec 21 – 27", "Dec 28 – Jan 3" */
function weekRange(start: Date): string {
  const end = addDays(start, 6);
  const month = start.getMonth() === end.getMonth() ? '' : `${MONTHS[end.getMonth()]} `;
  return `${MONTHS[start.getMonth()]} ${start.getDate()} – ${month}${end.getDate()}`;
}

const count = (n: number) => (n === 1 ? '1 task' : `${n} tasks`);

/** Where a week's time went: per day and per category. Only finished tasks count. */
export default function InsightsScreen() {
  const router = useRouter();
  const now = useNow();
  const { clockTasks, isPending, isError, error, refetch } = useClockTasks();
  const [back, setBack] = useState(0); // weeks ago
  const [refreshing, setRefreshing] = useState(false);

  const start = addDays(weekStart(now), -7 * back);
  const week = useMemo(() => weekInsights(clockTasks, addDays(weekStart(now), -7 * back), now), [clockTasks, now, back]);
  // One day of the week, or null for all of it
  const [picked, setPicked] = useState<number | null>(null);
  const day = picked === null ? null : week.days[picked];
  const turnTo = (weeks: number) => {
    setBack(weeks);
    setPicked(null);
  };
  const older = clockTasks.some((t) => t.done && t.start < start);

  const refresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  return (
    <Screen
      tabs={false}
      onRefresh={refresh}
      refreshing={refreshing}
      header={<HeaderPanel title="Your week" left={<CircleButton icon="arrow-back" label="Back" onPress={() => router.back()} />} />}
    >
      <Panel style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs, paddingVertical: space.md }}>
        <View style={{ flex: 1 }}>
          <Text variant="subtitle">{back === 0 ? 'This week' : back === 1 ? 'Last week' : `${back} weeks ago`}</Text>
          <Text variant="small" muted>{weekRange(start)}</Text>
        </View>
        <ArrowButton dir="left" label="Previous week" disabled={!older} onPress={() => turnTo(back + 1)} />
        <ArrowButton dir="right" label="Next week" disabled={back === 0} onPress={() => turnTo(back - 1)} />
      </Panel>

      {isPending ? (
        [130, 220, 200].map((height) => <Skeleton key={height} height={height} />)
      ) : isError && !clockTasks.length ? (
        <EmptyState icon="cloud-off" title="Couldn't load your week" message={errorMessage(error)} actionLabel="Try again" onAction={refresh} />
      ) : !week.done ? (
        <EmptyState
          icon="insights"
          title={back ? 'Nothing finished that week' : 'Nothing finished yet'}
          message="Finish tasks on the Clock to see where your time goes."
        />
      ) : (
        <>
          <Total week={week} day={day} current={back === 0} />
          <Days week={week} now={now} picked={picked} onPick={setPicked} />
          <Categories shown={day ?? week} />
          <StepsPanel days={day ? [day.date] : week.days.map((d) => d.date)} />
          <Text variant="small" muted center style={{ padding: space.lg }}>
            Finished tasks count with their planned time, on the day they were planned for.
          </Text>
        </>
      )}
    </Screen>
  );
}

type Day = WeekInsights['days'][number];

function Total({ week, day, current }: { week: WeekInsights; day: Day | null; current: boolean }) {
  const shown = day ?? week;
  const change = week.minutes - week.before;
  const other = current ? 'this time last week' : 'the week before';
  return (
    <Panel style={{ gap: 2 }}>
      <Text variant="label" muted accessibilityLiveRegion="polite">{day ? formatDay(day.date) : 'Time on finished tasks'}</Text>
      <Text variant="display">{shown.minutes ? formatDuration(shown.minutes) : 'Nothing finished'}</Text>
      <Text>{shown.planned ? `${shown.done} of ${count(shown.planned)} done` : 'No tasks planned'}</Text>
      {!day && week.before > 0 && (
        <Text variant="small" muted>
          {change === 0 ? `The same as ${other}` : `${formatDuration(Math.abs(change))} ${change > 0 ? 'more' : 'less'} than ${other}`}
        </Text>
      )}
    </Panel>
  );
}

/** One bar a day. Tap one to see only that day, and again for the whole week. */
function Days({ week, now, picked, onPick }: { week: WeekInsights; now: Date; picked: number | null; onPick: (day: number | null) => void }) {
  const { c } = useTheme();
  const most = Math.max(...week.days.map((d) => d.minutes));
  return (
    <Panel style={{ gap: space.lg }}>
      <View>
        <Text variant="title" accessibilityRole="header">By day</Text>
        <Text variant="small" muted accessibilityLiveRegion="polite">
          {picked === null ? 'Tap a day to see only that one' : 'Tap it again for the whole week'}
        </Text>
      </View>
      <View style={{ flexDirection: 'row' }}>
        {week.days.map((d, i) => (
          <Tap
            key={i}
            haptic
            disabled={d.date > startOfDay(now) && !d.minutes}
            accessibilityLabel={`${formatDay(d.date)}, ${d.done ? `${formatDuration(d.minutes)}, ${count(d.done)}` : 'nothing finished'}`}
            accessibilityState={{ selected: i === picked }}
            onPress={() => onPick(i === picked ? null : i)}
            style={{ flex: 1, alignItems: 'center', gap: 6 }}
          >
            <View style={{ height: PLOT_HEIGHT, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'flex-end', borderBottomWidth: 1, borderColor: c.outline }}>
              {d.minutes > 0 && (
                <View
                  style={{
                    width: 22, height: Math.max(4, (d.minutes / most) * PLOT_HEIGHT), borderTopLeftRadius: 6, borderTopRightRadius: 6,
                    backgroundColor: picked === null || i === picked ? c.sage : c.outline,
                  }}
                />
              )}
            </View>
            <Text variant="label" muted={picked !== null && i !== picked}>{'MTWTFSS'[isoWeekday(d.date) - 1]}</Text>
          </Tap>
        ))}
      </View>
    </Panel>
  );
}

function Categories({ shown }: { shown: Pick<Day, 'minutes' | 'categories'> }) {
  const { c, tint, onTint } = useTheme();
  const { byKey } = useCategories();
  if (!shown.categories.length) return null;
  return (
    <Panel style={{ gap: space.lg }}>
      <Text variant="title" accessibilityRole="header">By category</Text>
      {shown.categories.map(({ key, minutes, done }) => {
        const category = byKey(key);
        const share = (minutes / shown.minutes) * 100;
        const percent = share < 1 ? 'under 1%' : `${Math.round(share)}%`;
        return (
          <View
            key={key}
            accessible
            accessibilityLabel={`${category.name}, ${formatDuration(minutes)}, ${percent}, ${count(done)}`}
            style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}
          >
            <View style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: tint(category.color) }}>
              <Icon name={categoryIcon(category.icon)} size={20} color={onTint(category.color)} />
            </View>
            <View style={{ flex: 1, gap: 5 }}>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.sm }}>
                <Text variant="subtitle" numberOfLines={1} style={{ flex: 1 }}>{category.name}</Text>
                <Text variant="label">{formatDuration(minutes)}</Text>
              </View>
              <View style={{ height: 8, borderRadius: 4, backgroundColor: c.circle, overflow: 'hidden' }}>
                <View style={{ height: '100%', width: `${share}%`, minWidth: 4, borderRadius: 4, backgroundColor: tint(category.color) }} />
              </View>
              <Text variant="small" muted>{`${percent} · ${count(done)}`}</Text>
            </View>
          </View>
        );
      })}
    </Panel>
  );
}
