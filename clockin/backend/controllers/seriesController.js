const Series = require('../models/Series');
const Task = require('../models/Task');
const { occursOn, createOccurrence } = require('../services/seriesService');
const { unpublishTask } = require('../services/postService');
const { HttpError, pick } = require('../utils/http');

const TASK_FIELDS = ['taskTitle', 'category', 'timeRange', 'description', 'alarm'];
const RULE_FIELDS = [...TASK_FIELDS, 'days', 'endDate'];

const checkRange = ({ startDate, endDate }) => {
  if (endDate && endDate < startDate) throw new HttpError(400, 'The end date must be after the start date');
};

const ownTask = async (req, taskId) => {
  if (typeof taskId !== 'string') throw new HttpError(400, 'Invalid taskId');
  const task = await Task.findOne({ _id: taskId, user: req.user.id });
  if (!task) throw new HttpError(404, 'Task not found');
  return task;
};

const ownSeries = async (req) => {
  const series = await Series.findOne({ _id: req.params.id, user: req.user.id });
  if (!series) throw new HttpError(404, 'Repeating task not found');
  return series;
};

const getSeries = async (req, res) => {
  res.json({ series: await Series.find({ user: req.user.id }) });
};

// Starts a repeating task. With taskId, that existing task becomes its first day.
const createSeries = async (req, res) => {
  const { taskId } = req.body || {};
  const existing = taskId === undefined ? null : await ownTask(req, taskId);
  if (existing?.series) throw new HttpError(400, 'This task already repeats');

  const series = new Series({ ...pick(req.body, [...RULE_FIELDS, 'startDate']), user: req.user.id });
  await series.validate();
  checkRange(series);

  let task = null;
  if (existing) {
    existing.set({ ...pick(req.body, TASK_FIELDS), series: series._id, date: series.startDate });
    await existing.validate();
    await series.save();
    task = await existing.save();
  } else {
    await series.save();
    if (occursOn(series, series.startDate)) task = await createOccurrence(series, series.startDate);
  }
  res.status(201).json({ series, task });
};

// Changes this and future days. Earlier days keep what was recorded.
const updateSeries = async (req, res) => {
  const { taskId } = req.body || {};
  const series = await ownSeries(req);
  const task = taskId === undefined ? null : await ownTask(req, taskId);
  if (task && String(task.series) !== String(series._id)) throw new HttpError(400, 'That task is not in this repeat');

  series.set(pick(req.body, RULE_FIELDS));
  await series.validate();
  checkRange(series);
  if (task) {
    task.set(pick(req.body, TASK_FIELDS));
    await task.validate();
  }
  await series.save();
  if (task) await task.save();
  res.json({ series, task });
};

// Stops repeating. Existing days stay as normal tasks, except taskId if given.
const deleteSeries = async (req, res) => {
  const { taskId } = req.query;
  const series = await ownSeries(req);
  const task = taskId === undefined ? null : await ownTask(req, taskId);

  await series.deleteOne();
  if (task) {
    await task.deleteOne();
    await unpublishTask(task._id);
  }
  await Task.updateMany({ series: series._id }, { $unset: { series: 1 } });
  res.json({ message: 'Repeat stopped' });
};

module.exports = { getSeries, createSeries, updateSeries, deleteSeries };
