import { cardFromDay, factsOf, linesOf, headline, type CardInfo } from '@/features/share/cards';
import { placeNames } from '@/features/social/places';
import { partStart, toSongs } from '@/features/social/songs';
import { characterTimeline, clockTimeline, counterAt, digitalTimeline, friendLooks, inOrder, latestMoment, todoTimeline } from '@/widgets/data';
import { lookOf, outfitFor } from '../character';
import { shortCount } from '../count';
import { findCategory, READY_MADE } from '../categories';
import { cropRect, keepInside, largestFrame, mirrored, turnedRight, UNTOUCHED } from '../crop';
import { dateKey, formatDuration, formatRange, parseDateKey } from '../dates';
import { weekInsights } from '../insights';
import { withNames } from '../people';
import { arrange } from '../photoOrder';
import { planReminders, taskAlerts } from '../reminders';
import { hasEnded, occursOn, repeatLabel, seriesOverlaps } from '../series';
import { coversMinute, findOverlap, isOnClock, missedTasks, overdueTasks, toClockTask } from '../tasks';
import type { MomentPerson, Series, Task } from '../types';

// 2026-01-05 is a Monday.
const series = (extra: Partial<Series> = {}): Series => ({
  _id: 's1',
  taskTitle: 'Read',
  category: 'self',
  timeRange: '09:00-10:00',
  days: [1, 2, 3, 4, 5],
  startDate: '2026-01-05',
  endDate: null,
  skipDates: [],
  alarm: { enabled: true, minutesBefore: 10 },
  ...extra,
});
const task = (extra: Partial<Task> = {}) =>
  toClockTask({
    _id: 't1',
    taskTitle: 'Read',
    category: 'self',
    timeRange: '09:00-10:00',
    status: 'pending',
    images: [],
    setPublic: false,
    date: '2026-01-05',
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    ...extra,
  })!;

test('formats', () => {
  expect(formatRange('09:00-13:30', false)).toBe('9:00 AM – 1:30 PM');
  expect(formatRange('09:00-13:30', true)).toBe('09:00 – 13:30');
  expect(formatDuration(150)).toBe('2h 30m');
  expect(dateKey(parseDateKey('2026-02-03')!)).toBe('2026-02-03');
});

test('a task sits on its own date, not the day it was created', () => {
  expect(task().start).toEqual(new Date(2026, 0, 5, 9));
  expect(toClockTask({ ...task().raw, timeRange: 'nope' })).toBeNull();
});

test('overnight tasks stay on the clock until they end', () => {
  const night = task({ timeRange: '23:00-01:00' });
  expect(night.overnight).toBe(true);
  expect(isOnClock(night, new Date(2026, 0, 6, 0, 30))).toBe(true);
  expect(isOnClock(night, new Date(2026, 0, 6, 1, 30))).toBe(false);
  expect(isOnClock(task(), new Date(2026, 0, 6, 0, 1))).toBe(false);
  expect(coversMinute(night, 30)).toBe(true);
  expect(coversMinute(night, 60)).toBe(false);
});

test('overlap: active tasks block, hidden finished ones do not', () => {
  const start = new Date(2026, 0, 5, 9, 30);
  const end = new Date(2026, 0, 5, 11);
  const done = task({ status: 'completed' });
  expect(findOverlap(start, end, [task()], new Set())).toMatch('active task');
  expect(findOverlap(start, end, [done], new Set())).toMatch('Hide that task');
  expect(findOverlap(start, end, [done], new Set(['t1']))).toBeNull();
  expect(findOverlap(new Date(2026, 0, 5, 10), end, [task()], new Set())).toBeNull();
});

test('repeat days, dates and skipped days', () => {
  const s = series({ endDate: '2026-01-13', skipDates: ['2026-01-07'] });
  expect([5, 7, 10, 13, 14].map((d) => occursOn(s, new Date(2026, 0, d)))).toEqual([true, false, false, true, false]);
  expect(hasEnded(s, new Date(2026, 0, 13, 12))).toBe(false);
  expect(hasEnded(s, new Date(2026, 0, 14))).toBe(true);
  expect(repeatLabel([5, 1])).toBe('Mon, Fri');
  expect(repeatLabel([7, 6])).toBe('Weekends');
});

test('repeats overlap only on shared days, including across the week end', () => {
  expect(seriesOverlaps(series(), [1], 570, 60)).toBe(true);
  expect(seriesOverlaps(series(), [1], 600, 60)).toBe(false);
  expect(seriesOverlaps(series(), [6, 7], 540, 60)).toBe(false);
  const sundayNight = series({ days: [7], timeRange: '23:00-01:00' });
  expect(seriesOverlaps(sundayNight, [1], 30, 30)).toBe(true);
  expect(seriesOverlaps(sundayNight, [2], 30, 30)).toBe(false);
});

test('reminders cover open tasks and coming repeat days, without doubles', () => {
  const now = new Date(2026, 0, 5, 8);
  const today = (status: Task['status']) => task({ status, series: 's1', alarm: { enabled: true, minutesBefore: 10 } });
  const open = planReminders([today('pending')], [series()], now, 7);
  expect(open[0].at).toEqual(new Date(2026, 0, 5, 9, 50));
  expect(open[1]).toEqual({ title: 'Read', minutesBefore: 0, at: new Date(2026, 0, 5, 10) }); // the check-in
  expect(open).toHaveLength(12); // two each: today + Tue–Fri + next Monday
  expect(planReminders([today('completed')], [series()], now, 7)).toHaveLength(10);
  expect(planReminders([task()], [], now)).toHaveLength(1); // no reminder set, only the check-in
  expect(planReminders([], [series()], now, 365)).toHaveLength(60);
});

test('overdue tasks are unfinished ones from today or yesterday', () => {
  const at = (h: number, day = 5) => overdueTasks([task()], new Date(2026, 0, day, h)).length;
  expect(at(9)).toBe(0); // still going
  expect(at(10)).toBe(1);
  expect(at(23, 6)).toBe(1);
  expect(at(8, 7)).toBe(0); // too long ago
  expect(overdueTasks([task({ status: 'completed' })], new Date(2026, 0, 5, 12))).toHaveLength(0);
});

test('missed tasks are unfinished ones from the two weeks before today, newest first', () => {
  const list = [
    task({ _id: 'old', date: '2026-01-05' }),
    task({ _id: 'yesterday', date: '2026-01-19' }),
    task({ _id: 'late', date: '2026-01-19', timeRange: '23:00-01:00' }),
    task({ _id: 'done', date: '2026-01-18', status: 'completed' }),
    task({ _id: 'today', date: '2026-01-20' }),
  ];
  const ids = (day: number, h: number) => missedTasks(list, new Date(2026, 0, day, h)).map((t) => t.id);
  expect(ids(19, 12)).toEqual(['old']);
  expect(ids(20, 0)).toEqual(['yesterday']); // the late one is still going
  expect(ids(20, 12)).toEqual(['late', 'yesterday']);
});

test('a week counts finished tasks by day and category', () => {
  const done = (extra: Partial<Task>) => task({ status: 'completed', ...extra });
  const list = [
    done({ date: '2026-01-04', timeRange: '23:00-01:00' }), // the Sunday before, into Monday
    done({ date: '2026-01-12' }),
    done({ date: '2026-01-12', category: 'work', timeRange: '10:00-13:00' }),
    done({ date: '2026-01-14', category: 'work', timeRange: '22:00-00:30' }),
    task({ date: '2026-01-13' }),
    done({ date: '2026-01-05' }),
    done({ date: '2026-01-10' }),
  ];
  const now = new Date(2026, 0, 14, 12); // a Wednesday
  const week = weekInsights(list, now, now);
  expect(week).toMatchObject({ minutes: 390, done: 3, planned: 4, before: 60 });
  expect(week.days.map((d) => d.minutes)).toEqual([240, 0, 150, 0, 0, 0, 0]);
  expect(week.categories).toEqual([{ key: 'work', minutes: 330, done: 2 }, { key: 'self', minutes: 60, done: 1 }]);
  // A finished week is compared with all of the one before
  expect(weekInsights(list, new Date(2026, 0, 7), now)).toMatchObject({ minutes: 120, before: 120 });
});

test('place names leave out street addresses', () => {
  const area = { district: 'Poblacion', city: 'Makati', country: 'Philippines' };
  expect(placeNames({ ...area, name: '12 Rizal St', street: 'Rizal St' })).toEqual(['Poblacion, Makati', 'Makati', 'Makati, Philippines']);
  expect(placeNames({ ...area, name: 'Rizal St', street: 'Rizal St' })[0]).toBe('Poblacion, Makati');
  expect(placeNames({ ...area, name: 'Ayala Museum', street: 'Makati Ave' })[0]).toBe('Ayala Museum');
  expect(placeNames({})).toEqual([]);
});

test('song search keeps only songs with a preview', () => {
  const song = { trackName: 'A', artistName: 'B', artworkUrl100: 'https://x.mzstatic.com/100x100bb.jpg', previewUrl: 'https://p', trackViewUrl: 'https://l' };
  expect(toSongs([song, { ...song, previewUrl: undefined }])).toEqual([
    { title: 'A', artist: 'B', artwork: 'https://x.mzstatic.com/200x200bb.jpg', preview: 'https://p', link: 'https://l', start: 0, length: 30 },
  ]);
});

test('a song part stays inside the preview', () => {
  expect(partStart(-2, 10)).toBe(0);
  expect(partStart(12.34, 10)).toBe(12.3);
  expect(partStart(28, 10)).toBe(20);
  expect(partStart(5, 30)).toBe(0);
});

test('the to-do widget changes by itself when tasks start, end and the day is over', () => {
  const list = todoTimeline([task(), task({ _id: 't2', taskTitle: 'Run', timeRange: '07:00-07:30', status: 'completed' })], new Date(2026, 0, 5, 8), true);
  expect(list.map((e) => e.date)).toEqual([new Date(2026, 0, 5, 8), new Date(2026, 0, 5, 9), new Date(2026, 0, 5, 10), new Date(2026, 0, 6)]);
  expect(list[0].props).toMatchObject({ done: 1, total: 2, items: [{ title: 'Read', time: '09:00', now: false }, { title: 'Run', done: true }] });
  expect(list.map((e) => e.props.items[0]?.now)).toEqual([false, true, false, undefined]);
});

test('the clock widget moves its hand for a day and drops old tasks at midnight', () => {
  const list = clockTimeline({ face: 'today', tinted: 't' }, { face: 'empty', tinted: 'e' }, new Date(2026, 0, 5, 23, 47));
  expect(list.slice(0, 3).map((e) => e.props)).toEqual([
    { face: 'today', tinted: 't', minute: 1410 },
    { face: 'empty', tinted: 'e', minute: 0 },
    { face: 'empty', tinted: 'e', minute: 30 },
  ]);
  expect(list[list.length - 1].props.minute).toBe(-1);
});

test('the digital clock reads as the time of day while it counts up', () => {
  // What iOS shows: hours only once there are any
  const reads = (from: Date, now: Date, use24h: boolean) => {
    const { zero, before, after } = counterAt(from, use24h);
    const s = Math.floor((now.getTime() - zero) / 1000);
    const pad = (n: number) => String(n).padStart(2, '0');
    const h = Math.floor(s / 3600);
    const m = Math.floor(s / 60) % 60;
    return `${before}${h ? `${h}:${pad(m)}` : m}:${pad(s % 60)}${after}`;
  };
  const start = new Date(2026, 0, 5, 22, 40, 7);
  for (const use24h of [true, false]) {
    const list = digitalTimeline([], start, use24h);
    for (let minute = 0; minute < 2 * 1440; minute += 7) {
      const now = new Date(2026, 0, 5, 22, 41 + minute, 5);
      const entry = list.filter((e) => e.date <= now).at(-1)!;
      const h = now.getHours();
      const time = `:${String(now.getMinutes()).padStart(2, '0')}:05`;
      expect(reads(entry.date, now, use24h)).toBe(use24h ? `${String(h).padStart(2, '0')}${time}` : `${h % 12 || 12}${time}${h < 12 ? 'AM' : 'PM'}`);
      expect(entry.props).toMatchObject(counterAt(entry.date, use24h));
    }
    expect(list.at(-1)).toEqual({ date: new Date(2026, 0, 19), props: expect.objectContaining({ zero: 0 }) });
  }
});

test('the digital clock lists the current task, then next, missed and done ones', () => {
  const tasks = [
    task({ _id: 'a', taskTitle: 'Missed', timeRange: '06:00-07:00' }),
    task({ _id: 'b', taskTitle: 'Done', timeRange: '07:00-08:00', status: 'completed' }),
    task({ _id: 'c', taskTitle: 'Now', timeRange: '09:00-10:00' }),
    task({ _id: 'd', taskTitle: 'Later', timeRange: '12:00-13:00' }),
  ];
  const list = digitalTimeline(tasks, new Date(2026, 0, 5, 9, 30), true);
  expect(list[0].props).toMatchObject({ done: 1, total: 4, from: new Date(2026, 0, 5, 9).getTime(), to: new Date(2026, 0, 5, 10).getTime() });
  expect(list[0].props.items.map((t) => t.title)).toEqual(['Now', 'Later', 'Missed', 'Done']);
  const ten = list.find((e) => e.date.getTime() === new Date(2026, 0, 5, 10).getTime())!;
  expect(ten.props.items.map((t) => [t.title, t.now])).toEqual([['Later', false], ['Missed', false], ['Now', false], ['Done', false]]);
});

test('the moment widget shows the newest one from a friend', () => {
  const person = (_id: string, createdAt?: string) =>
    ({ user: { _id, username: _id }, streak: 0, moments: createdAt ? [{ _id: `m-${_id}`, createdAt }] : [] }) as never;
  const people = [person('me', '2026-01-05T09:00:00Z'), person('a', '2026-01-05T07:00:00Z'), person('b', '2026-01-05T08:00:00Z'), person('c')];
  expect(latestMoment(people, 'me')?.moment._id).toBe('m-b');
  expect(latestMoment([person('me', '2026-01-05T09:00:00Z')], 'me')).toBeNull();
});

test('the character dresses for the category, and the ones you make share the free outfit', () => {
  const idle = { category: null, night: false, allDone: false };
  expect(new Set(READY_MADE.map((c) => outfitFor(c.key))).size).toBe(READY_MADE.length);
  expect(outfitFor('side-project-ab12')).toBe('free');
  expect(outfitFor('constructor')).toBe('free');
  expect(lookOf({ ...idle, category: { key: 'work', name: 'Work' } })).toEqual({ kind: 'boy', outfit: 'work', label: 'Working' });
  expect(lookOf({ ...idle, category: { key: 'work', name: 'Cafe job' } })).toEqual({ kind: 'boy', outfit: 'work', label: 'Cafe job' });
  expect(lookOf({ ...idle, character: 'girl' }).kind).toBe('girl');
  expect(lookOf(idle).outfit).toBe('free');
  expect(lookOf({ ...idle, allDone: true }).outfit).toBe('party');
  expect(lookOf({ ...idle, night: true, allDone: true }).outfit).toBe('night');
});

test('the character widget changes with tasks, at night and in the morning', () => {
  const now = new Date(2026, 9, 27, 8, 0);
  const task = toClockTask({ _id: 'a', taskTitle: 'Class', category: 'school', timeRange: '09:00-10:00', date: '2026-10-27', status: 'pending' } as Task)!;
  const looks = characterTimeline([task], now, (key) => findCategory(READY_MADE, key));
  expect(looks.map((e) => [e.date.getHours(), e.props.outfit])).toEqual([[8, 'free'], [9, 'school'], [10, 'free'], [21, 'night'], [6, 'free']]);
});

test('counts next to an icon stay short', () => {
  expect([0, 950, 1000, 1290, 17_400, 999_999, 3_460_000].map(shortCount)).toEqual(['0', '950', '1K', '1.2K', '17K', '999K', '3.4M']);
});

test('cropping takes the part of the photo inside the frame, and never leaves the photo', () => {
  const photo = { width: 4000, height: 3000 };
  expect(cropRect(photo, photo, UNTOUCHED)).toEqual({ width: 4000, height: 3000, originX: 0, originY: 0 });
  const square = { ...UNTOUCHED, ratio: 1 };
  expect(cropRect(photo, photo, square)).toEqual({ width: 3000, height: 3000, originX: 500, originY: 0 });
  // Dragged all the way right, the left edge of the photo shows
  const { x, y } = keepInside(photo, { ...square, x: 9, y: 9 });
  expect(y).toBe(0);
  expect(cropRect(photo, photo, { ...square, x }).originX).toBe(0);
  expect(cropRect(photo, photo, { ...square, x: -x }).originX).toBe(1000);
  expect(cropRect(photo, photo, { ...square, zoom: 2 })).toEqual({ width: 1500, height: 1500, originX: 1250, originY: 750 });
});

test('a turned, tilted or flipped photo still fills the frame', () => {
  const photo = { width: 4000, height: 3000 };
  expect(cropRect(photo, { width: 3000, height: 4000 }, turnedRight(UNTOUCHED))).toEqual({ width: 3000, height: 4000, originX: 0, originY: 0 });
  expect(mirrored({ ...UNTOUCHED, turns: 1, tilt: 10, x: 0.2 })).toMatchObject({ flip: true, turns: 3, tilt: -10, x: -0.2 });

  for (const tilt of [-45, -12, 0, 7, 45]) {
    for (const ratio of [null, 1, 0.8]) {
      for (const turns of [0, 1]) {
        const edit = keepInside(photo, { ...UNTOUCHED, ratio, turns, tilt, zoom: 1.5, x: 5, y: -5 });
        const full = largestFrame(photo, edit);
        const [w, h] = [full.width / 1.5, full.height / 1.5];
        const a = (tilt * Math.PI) / 180;
        const [halfWidth, halfHeight] = turns ? [1500, 2000] : [2000, 1500];
        for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
          const px = (sx / 2 - edit.x) * w;
          const py = (sy / 2 - edit.y) * h;
          expect(Math.abs(px * Math.cos(a) + py * Math.sin(a))).toBeLessThanOrEqual(halfWidth + 0.01);
          expect(Math.abs(py * Math.cos(a) - px * Math.sin(a))).toBeLessThanOrEqual(halfHeight + 0.01);
        }
      }
    }
  }
});

test('task alerts are the reminders that went off for tasks still open', () => {
  const at = (h: number, m = 0) => new Date(2026, 0, 5, h, m);
  const make = (over: object) => toClockTask({ _id: 'a', taskTitle: 'Run', category: 'self', timeRange: '09:00-10:00', date: '2026-01-05', status: 'pending', alarm: { enabled: true, minutesBefore: 10 }, ...over } as Task)!;
  const kinds = (now: Date, over = {}) => taskAlerts([make(over)], now).map((a) => a.kind);
  expect(kinds(at(9, 49))).toEqual([]);
  expect(kinds(at(9, 50))).toEqual(['ending']);
  expect(kinds(at(9, 55), { alarm: { enabled: false, minutesBefore: 10 } })).toEqual([]);
  expect(kinds(at(10))).toEqual(['ended']);
  expect(kinds(at(10), { status: 'completed' })).toEqual([]);
  expect(taskAlerts([make({}), make({ _id: 'b', timeRange: '10:00-11:00' })], at(11)).map((a) => a.task.id)).toEqual(['b', 'a']);
});

test('tagged friends are named, then counted', () => {
  const person = (firstName: string, username = 'x') => ({ firstName, lastName: '', username });
  expect(withNames([])).toBe('');
  expect(withNames([person('Bo')])).toBe('with Bo');
  expect(withNames([person('Bo'), person('', 'cy')])).toBe('with Bo and cy');
  expect(withNames([person('Bo'), person('Cy'), person('Di')])).toBe('with Bo and 2 others');
});

test('the character widget shows busy friends first, and only those who share', () => {
  const idle = { category: null, night: false, allDone: false };
  const person = (id: string, status: object | null) => ({ user: { _id: id, username: id, firstName: '', profilePicture: '' }, streak: 0, moments: [], status }) as MomentPerson;
  const people = [person('me', idle), person('bo', idle), person('cy', null), person('di', { ...idle, category: { key: 'work', name: 'Work' } })];
  expect(friendLooks(people, 'me').map((f) => [f.name, f.look.label])).toEqual([['di', 'Working'], ['bo', 'Free time']]);
  expect(inOrder('me', ['a', 'b', 'c'])).toEqual(['me', 'a', 'b', 'c']);
  expect(inOrder('me', ['a', 'b', 'c', 'd'])).toEqual(['a', 'b', 'c', 'd', 'me']);
});

test('photos keep their chosen order, and new ones go last', () => {
  expect(arrange(['a', 'b', 'c'])).toEqual(['a', 'b', 'c']);
  expect(arrange(['a', 'b', 'c', 'd'], ['c', 'gone', 'a'])).toEqual(['c', 'a', 'b', 'd']);
});

test('pictures say what, how long and when', () => {
  const category = findCategory([], 'self');
  const items = [30, 45, 60, 15, 90].map((minutes, i) => ({ title: `T${i}`, category, start: i * 60, minutes, time: `at ${i}` }));
  const card: CardInfo = { kind: 'tasks', items, when: 'Sat', day: 'Sat', place: 'Cebu', photos: [] };
  expect(factsOf(card)).toEqual([
    [['T0', '30m'], ['T1', '45m'], ['T2', '1h'], ['2 more', '1h 45m']],
    [['Total', '4h'], ['Place', 'Cebu']],
    [['Day', 'Sat']],
  ]);
  const { lines, under } = linesOf(card);
  expect(lines.map((l) => [l.title, l.detail, l.slices.length])).toEqual([['T0', '30m · at 0', 1], ['T1', '45m · at 1', 1], ['T2', '1h · at 2', 1], ['2 more', '1h 45m', 2]]);
  expect(under).toBe('Sat · Cebu');
  expect(headline(card).big).toBe('4h');
  const day = cardFromDay([task({ taskTitle: 'Secret' })!], new Date(2026, 0, 5));
  expect(JSON.stringify([factsOf(day), linesOf(day), headline(day)])).not.toContain('Secret');
});
