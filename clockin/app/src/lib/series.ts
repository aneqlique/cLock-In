import { WEEKDAYS, dateKey, isoWeekday, parseRange } from './dates';
import type { RepeatRule, Series } from './types';

const DAY = 1440;
const WEEK = 7 * DAY;

export const EVERY_DAY = [1, 2, 3, 4, 5, 6, 7];
export const WEEKDAY_DAYS = [1, 2, 3, 4, 5];
export const WEEKEND_DAYS = [6, 7];

export const sameDays = (a: number[], b: number[]) => a.length === b.length && a.every((d) => b.includes(d));
export const sameRule = (a: RepeatRule, b: RepeatRule) => sameDays(a.days, b.days) && a.endDate === b.endDate;

/** "Every day", "Weekdays", "Mon, Wed" */
export function repeatLabel(days: number[]): string {
  if (sameDays(days, EVERY_DAY)) return 'Every day';
  if (sameDays(days, WEEKDAY_DAYS)) return 'Weekdays';
  if (sameDays(days, WEEKEND_DAYS)) return 'Weekends';
  return [...days].sort().map((d) => WEEKDAYS[d - 1]).join(', ');
}

// "YYYY-MM-DD" strings compare in date order.
export function occursOn(s: Series, day: Date): boolean {
  const key = dateKey(day);
  return (
    s.days.includes(isoWeekday(day)) &&
    key >= s.startDate &&
    (!s.endDate || key <= s.endDate) &&
    !s.skipDates.includes(key)
  );
}

export const hasEnded = (s: Series, now: Date) => !!s.endDate && s.endDate < dateKey(now);

export function seriesTimes(s: Pick<Series, 'timeRange'>): { startMinute: number; duration: number } | null {
  const range = parseRange(s.timeRange);
  return range && { startMinute: range[0], duration: (range[1] - range[0] + DAY) % DAY || DAY };
}

/** Whether a task repeating on `days` at this time would ever share a slot with `s`. */
export function seriesOverlaps(s: Series, days: number[], startMinute: number, duration: number): boolean {
  const times = seriesTimes(s);
  if (!times) return false;
  return s.days.some((a) =>
    days.some((b) => {
      const from = a * DAY + times.startMinute;
      const other = b * DAY + startMinute;
      // Distance around the week, so Sunday night meets Monday morning.
      return (other - from + WEEK) % WEEK < times.duration || (from - other + WEEK) % WEEK < duration;
    })
  );
}
