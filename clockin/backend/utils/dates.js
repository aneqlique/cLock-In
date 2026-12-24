// Task days are the user's local calendar day, sent by the app as "YYYY-MM-DD".
const isDateString = (value) => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
};

// A moment's calendar day in the user's time zone, e.g. "Asia/Manila"
const dayIn = (date, timeZone) => new Intl.DateTimeFormat('en-CA', { timeZone, dateStyle: 'short' }).format(date);
const timeIn = (date, timeZone) => new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(date);

// "14:05" as minutes since midnight, or null
const minuteOf = (time) => {
  const [, h, m] = /^(\d{1,2}):(\d{2})$/.exec(String(time).trim()) ?? [];
  return h === undefined || h > 23 || m > 59 ? null : h * 60 + Number(m);
};

const isTimeZone = (value) => {
  if (typeof value !== 'string' || !value) return false;
  try {
    dayIn(new Date(), value);
    return true;
  } catch {
    return false;
  }
};

// 1 = Monday … 7 = Sunday, the same numbering Dart uses.
const isoWeekday = (dateString) => new Date(`${dateString}T00:00:00Z`).getUTCDay() || 7;

const dateField = (options = {}) => ({
  type: String,
  validate: { validator: (v) => v == null || isDateString(v), message: 'Invalid date' },
  ...options,
});

module.exports = { isDateString, isTimeZone, dayIn, timeIn, minuteOf, isoWeekday, dateField };
