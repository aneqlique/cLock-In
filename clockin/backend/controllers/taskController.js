const Task = require('../models/Task');
const User = require('../models/User');
const { readExtras, publishTask, unpublishTask, refreshInGroups, forgetTask } = require('../services/postService');
const { createOccurrencesFor, skipDate } = require('../services/seriesService');
const { TAG_FIELDS, readTags } = require('../services/tagService');
const { isDateString } = require('../utils/dates');
const { HttpError, pick } = require('../utils/http');

const EDITABLE_FIELDS = [
  'taskTitle',
  'category',
  'timeRange',
  'description',
  'status',
  'images',
  'setPublic',
  'audience',
  'completedAt',
  'alarm',
];

// Keeps the feed in step with the task.
const syncPosts = async (task) => {
  const user = await User.findById(task.user);
  if (!user) throw new HttpError(404, 'User not found');
  await refreshInGroups(task, user);
  if (task.setPublic) await publishTask(task, user);
  else await unpublishTask(task._id);
};

// With ?date=YYYY-MM-DD, first creates that day's repeating tasks.
const getTask = async (req, res) => {
  const { date } = req.query;
  if (date !== undefined) {
    if (!isDateString(date)) throw new HttpError(400, 'Invalid date');
    await createOccurrencesFor(req.user.id, date);
  }
  const tasks = await Task.find({ user: req.user.id }).populate('people', TAG_FIELDS);
  res.json({ tasks });
};

const createTask = async (req, res) => {
  const people = await readTags(req.body, req.user.id);
  const task = await Task.create({ ...pick(req.body, [...EDITABLE_FIELDS, 'date']), ...readExtras(req.body), people, user: req.user.id });
  if (task.setPublic) await syncPosts(task);
  res.status(201).json(await task.populate('people', TAG_FIELDS));
};

const updateTask = async (req, res) => {
  const updates = { ...pick(req.body, EDITABLE_FIELDS), ...readExtras(req.body) };
  if (req.body?.people !== undefined) {
    const before = await Task.findOne({ _id: req.params.id, user: req.user.id }).select('people').lean();
    updates.people = await readTags(req.body, req.user.id, before?.people);
  }
  if (updates.status === 'completed' && !updates.completedAt) updates.completedAt = new Date();

  // On another day it's a task of its own: its rule can already have one there
  const { date } = req.body ?? {};
  if (date !== undefined && !isDateString(date)) throw new HttpError(400, 'Invalid date');
  const moved = date !== undefined && !(await Task.exists({ _id: req.params.id, user: req.user.id, date }));
  if (moved) updates.date = date;

  // Matching on the owner means someone else's task looks like it doesn't exist.
  const task = await Task.findOneAndUpdate(
    { _id: req.params.id, user: req.user.id },
    { $set: updates, ...(moved && { $unset: { series: 1 } }) },
    { new: true, runValidators: true }
  );
  if (!task) throw new HttpError(404, 'Task not found');

  await syncPosts(task);
  res.json(await task.populate('people', TAG_FIELDS));
};

const deleteTask = async (req, res) => {
  const task = await Task.findOne({ _id: req.params.id, user: req.user.id });
  if (!task) throw new HttpError(404, 'Task not found');
  // Skip the day first, so a refresh at the same moment can't bring it back
  if (task.series) await skipDate(task.series, task.date);
  await task.deleteOne();
  await forgetTask(task._id);
  res.json({ message: 'Task deleted successfully' });
};

module.exports = { getTask, createTask, updateTask, deleteTask };
