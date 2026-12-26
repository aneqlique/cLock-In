const mongoose = require('mongoose');
const Feedback = require('../models/Feedback');
const Message = require('../models/Message');
const Moment = require('../models/Moment');
const Post = require('../models/Post');
const Report = require('../models/Report');
const User = require('../models/User');
const { friendIds } = require('../services/relationService');
const { requireVisiblePost } = require('../services/visibilityService');
const { HttpError } = require('../utils/http');

const gone = () => new HttpError(404, "That isn't there anymore.");
const words = (...parts) => parts.filter(Boolean).join('\n');

// What's being reported, as the reporter can see it. Anything else looks like it doesn't exist.
const FIND = {
  post: async (id, me) => {
    await requireVisiblePost(id, me);
    const p = await Post.findById(id).lean();
    return { about: p.userId, text: words(p.taskTitle, p.description, ...(p.tasks ?? []).map((t) => words(t.taskTitle, t.description))), images: p.images };
  },
  comment: async (id, me, postId) => {
    await requireVisiblePost(postId, me);
    const comment = (await Post.findById(postId).select('comments').lean()).comments.find((c) => String(c._id) === id);
    return comment && { about: comment.userId, text: comment.comment, post: postId };
  },
  moment: async (id, me) => {
    const m = await Moment.findOne({ _id: id, userId: { $in: await friendIds(me) } }).lean();
    return m && { about: m.userId, text: words(m.taskTitle, m.note), images: [m.image] };
  },
  message: async (id, me) => {
    const m = await Message.findOne({ _id: id, to: me }).lean();
    return m && { about: m.from, text: m.text || `Shared post ${m.post}` };
  },
  person: async (id) => {
    const u = await User.findById(id).lean();
    return u && { about: u._id, text: words(`@${u.username}`, `${u.firstName} ${u.lastName}`, u.bio), images: u.profilePicture ? [u.profilePicture] : [] };
  },
};

const createReport = async (req, res) => {
  const { kind, id, postId, reason, details } = req.body || {};
  if (typeof kind !== 'string' || !Object.hasOwn(FIND, kind)) throw new HttpError(400, 'Invalid report');
  if (typeof id !== 'string' || !mongoose.isValidObjectId(id) || (kind === 'comment' && !mongoose.isValidObjectId(postId))) throw new HttpError(400, 'Invalid report');
  if (details !== undefined && typeof details !== 'string') throw new HttpError(400, 'Invalid report');
  const found = await FIND[kind](id, req.user.id, postId);
  if (!found) throw gone();
  if (String(found.about) === String(req.user.id)) throw new HttpError(400, "You can't report yourself.");
  await Report.findOneAndUpdate(
    { from: req.user.id, kind, target: id },
    { $set: { ...found, reason, details, closed: false, createdAt: new Date() } },
    { upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );
  res.status(201).json({ message: 'Thanks. We will look at it.' });
};

const cut = (value, length) => (typeof value === 'string' ? value.slice(0, length) : undefined);

const sendFeedback = async (req, res) => {
  const { text, app } = req.body || {};
  if (typeof text !== 'string' || !text.trim()) throw new HttpError(400, 'Write something first');
  await Feedback.create({ kind: 'feedback', from: req.user.id, text, app: cut(app, 60) });
  res.status(201).json({ message: 'Thanks for your feedback!' });
};

// Sent by the app itself, also while logged out. Never stores who it was.
const reportCrash = async (req, res) => {
  const { text, stack, app } = req.body || {};
  await Feedback.create({ kind: 'crash', text: cut(text, 300) || 'Unknown error', stack: cut(stack, 4000), app: cut(app, 60) });
  res.status(201).json({ message: 'Saved' });
};

module.exports = { createReport, sendFeedback, reportCrash };
