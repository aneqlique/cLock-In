const Series = require('../models/Series');
const Task = require('../models/Task');
const { isoWeekday } = require('../utils/dates');

const occursOn = (series, date) =>
  series.days.includes(isoWeekday(date)) &&
  date >= series.startDate &&
  (!series.endDate || date <= series.endDate) &&
  !series.skipDates.includes(date);

// Creates the day's task for a rule. The unique (series, date) index makes this
// safe to run twice at the same time.
const createOccurrence = async (series, date) => {
  try {
    return await Task.findOneAndUpdate(
      { series: series._id, date },
      {
        $setOnInsert: {
          user: series.user,
          taskTitle: series.taskTitle,
          category: series.category,
          timeRange: series.timeRange,
          description: series.description,
          alarm: { enabled: series.alarm.enabled, minutesBefore: series.alarm.minutesBefore },
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  } catch (error) {
    if (error.code === 11000) return Task.findOne({ series: series._id, date });
    throw error;
  }
};

const createOccurrencesFor = async (userId, date) => {
  const rules = await Series.find({ user: userId });
  await Promise.all(rules.filter((s) => occursOn(s, date)).map((s) => createOccurrence(s, date)));
};

// Remembers that one day was deleted. Old skips can go: past days are never created.
const skipDate = (seriesId, date) =>
  Series.updateOne({ _id: seriesId }, { $push: { skipDates: { $each: [date], $slice: -60 } } });

module.exports = { occursOn, createOccurrence, createOccurrencesFor, skipDate };
