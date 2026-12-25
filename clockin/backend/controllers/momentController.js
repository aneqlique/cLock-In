const Moment = require('../models/Moment');
const Task = require('../models/Task');
const User = require('../models/User');
const { notifyFriends } = require('../services/notificationService');
const { friendIds } = require('../services/relationService');
const { statusesOf } = require('../services/statusService');
const { categorySnapshot } = require('../utils/categories');
const { isDateString } = require('../utils/dates');
const { HttpError } = require('../utils/http');

const DAY = 24 * 60 * 60 * 1000;
const SHOWN_DAYS = 7;
const MAX_STREAK_DAYS = 400;

const dayNumber = (date) => Date.parse(`${date}T00:00:00Z`) / DAY;

// Local days are at most a day away from the server's
const localDay = (value) => {
  if (!isDateString(value) || Math.abs(dayNumber(value) * DAY - Date.now()) > 2 * DAY) throw new HttpError(400, 'Invalid date');
  return value;
};

// Days in a row, up to today or yesterday, on which both people shared a moment
const streakOf = (mine, theirs, today) => {
  let day = dayNumber(today);
  const both = (n) => mine.has(n) && theirs.has(n);
  if (!both(day)) day -= 1;
  let count = 0;
  while (both(day - count)) count += 1;
  return count;
};

// You and your friends, each with recent moments (newest first) and your streak together
const getMoments = async (req, res) => {
  const today = localDay(req.query.date);
  const me = String(req.user.id);
  const ids = [me, ...(await friendIds(me)).map(String)];
  const [users, moments, days, statuses] = await Promise.all([
    User.find({ _id: { $in: ids } }).select('username firstName profilePicture').lean(),
    Moment.find({ userId: { $in: ids }, createdAt: { $gte: new Date(Date.now() - SHOWN_DAYS * DAY) } }).sort({ createdAt: -1 }).lean(),
    Moment.find({ userId: { $in: ids }, createdAt: { $gte: new Date(Date.now() - MAX_STREAK_DAYS * DAY) } }).select('userId date').lean(),
    statusesOf(ids),
  ]);
  const daysOf = new Map(ids.map((id) => [id, new Set()]));
  for (const d of days) daysOf.get(String(d.userId)).add(dayNumber(d.date));

  const people = users.map((user) => {
    const id = String(user._id);
    return {
      user,
      streak: id === me ? 0 : streakOf(daysOf.get(me), daysOf.get(id), today),
      moments: moments.filter((m) => String(m.userId) === id),
      status: statuses.get(id) ?? null,
    };
  });
  const latest = (p) => p.moments[0]?.createdAt.getTime() ?? 0;
  people.sort((a, b) => (String(b.user._id) === me) - (String(a.user._id) === me) || latest(b) - latest(a));
  res.json(people);
};

const createMoment = async (req, res) => {
  const { taskId, image, note, date } = req.body || {};
  if (typeof taskId !== 'string') throw new HttpError(400, 'Pick a task');
  if (typeof image !== 'string') throw new HttpError(400, 'Add a photo');
  if (note !== undefined && typeof note !== 'string') throw new HttpError(400, 'Invalid note');
  const day = localDay(date);
  const [task, user] = await Promise.all([Task.findOne({ _id: taskId, user: req.user.id }), User.findById(req.user.id)]);
  if (!task || !user) throw new HttpError(404, 'Task not found');
  const moment = await Moment.create({
    userId: user._id, taskId: task._id, taskTitle: task.taskTitle, category: task.category,
    ...categorySnapshot(user, task.category), image, note, date: day,
  });
  await notifyFriends(user._id, moment._id);
  res.status(201).json(moment);
};

const deleteMoment = async (req, res) => {
  const { deletedCount } = await Moment.deleteOne({ _id: req.params.id, userId: req.user.id });
  if (!deletedCount) throw new HttpError(404, 'Moment not found');
  res.json({ message: 'Moment removed' });
};

module.exports = { getMoments, createMoment, deleteMoment };
