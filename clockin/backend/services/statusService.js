const Series = require('../models/Series');
const Task = require('../models/Task');
const User = require('../models/User');
const { occursOn } = require('./seriesService');
const { dayIn, timeIn, minuteOf } = require('../utils/dates');

// Night on the app's clock face too
const isNight = (minute) => minute >= 21 * 60 || minute < 6 * 60;
const dayBefore = (day) => new Date(Date.parse(`${day}T00:00:00Z`) - 86400000).toISOString().slice(0, 10);

// The times of a task as minutes from midnight of `today`, or null
const spanOf = ({ date, timeRange }, today) => {
  const [start, end] = String(timeRange).split('-').map(minuteOf);
  if (start == null || end == null) return null;
  const from = date === today ? start : start - 1440;
  return { from, to: from + ((end - start + 1440) % 1440 || 1440) };
};

/**
 * What each of these people is up to, by id: their category's key and name, never the task itself,
 * and which character they picked.
 * Leaves out people who don't share it, and those whose app hasn't told us their time zone yet.
 */
const statusesOf = async (ids, now = new Date()) => {
  const users = await User.find({ _id: { $in: ids }, shareStatus: { $ne: false }, timeZone: { $nin: [null, ''] } })
    .select('timeZone categories character').lean();
  if (!users.length) return new Map();
  const local = new Map(users.map((u) => [String(u._id), { today: dayIn(now, u.timeZone), minute: minuteOf(timeIn(now, u.timeZone)) }]));
  const owners = users.map((u) => u._id);
  const days = [...new Set([...local.values()].flatMap(({ today }) => [today, dayBefore(today)]))];
  const [tasks, rules] = await Promise.all([
    Task.find({ user: { $in: owners }, date: { $in: days } }).select('user series date category timeRange status').lean(),
    Series.find({ user: { $in: owners } }).lean(),
  ]);
  return new Map(users.map((user) => {
    const id = String(user._id);
    const { today, minute } = local.get(id);
    const mine = tasks.filter((t) => String(t.user) === id && [today, dayBefore(today)].includes(t.date));
    // Repeating tasks are only created once their owner opens the app that day
    const made = new Set(mine.filter((t) => t.series).map((t) => `${t.series} ${t.date}`));
    for (const rule of rules.filter((r) => String(r.user) === id)) {
      for (const date of [today, dayBefore(today)]) {
        if (occursOn(rule, date) && !made.has(`${rule._id} ${date}`)) mine.push({ ...rule, date, status: 'pending' });
      }
    }
    const current = mine.find((t) => {
      const span = t.status !== 'completed' && spanOf(t, today);
      return span && minute >= span.from && minute < span.to;
    });
    const category = current && (user.categories || []).find((c) => c.key === current.category);
    const todays = mine.filter((t) => t.date === today);
    return [id, {
      character: user.character ?? 'boy',
      category: current ? { key: current.category, name: category?.name ?? '' } : null,
      night: isNight(minute),
      allDone: todays.length > 0 && todays.every((t) => t.status === 'completed'),
    }];
  }));
};

module.exports = { statusesOf };
