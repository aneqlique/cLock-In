const mongoose = require('mongoose');
const Message = require('../models/Message');
const User = require('../models/User');
const { pair, isBlocked, blockedIds, relationWith, describePeople } = require('../services/relationService');
const { requireVisiblePost, visiblePosts } = require('../services/visibilityService');
const { HttpError } = require('../utils/http');

const PAGE = 40;

// Messages as the viewer may see them. A post they can't see, or that's gone, comes as `post: null`.
const forViewer = async (messages, viewerId) => {
  const ids = messages.map((m) => m.post).filter(Boolean);
  const posts = ids.length ? await visiblePosts(ids, viewerId) : [];
  const preview = (id) => {
    const post = posts.find((p) => String(p._id) === String(id));
    return post ? { _id: post._id, title: post.taskTitle, image: post.images?.[0], username: post.username } : null;
  };
  return messages.map(({ _id, from, text, post, createdAt }) => ({ _id, from, text, createdAt, ...(post && { post: preview(post) }) }));
};

// Someone who blocked you, or who you blocked, looks the same as someone who doesn't exist.
const otherPerson = async (req) => {
  const { id } = req.params;
  if (id === req.user.id) throw new HttpError(400, "You can't message yourself.");
  if (!(await User.exists({ _id: id })) || (await isBlocked(req.user.id, id))) throw new HttpError(404, 'User not found');
  return id;
};

// Everyone you have messages with, newest first
const getChats = async (req, res) => {
  const me = new mongoose.Types.ObjectId(String(req.user.id));
  const hidden = await blockedIds(me);
  const chats = await Message.aggregate([
    { $match: { $or: [{ from: me, to: { $nin: hidden } }, { to: me, from: { $nin: hidden } }] } },
    { $sort: { _id: -1 } },
    {
      $group: {
        _id: { $cond: [{ $eq: ['$from', me] }, '$to', '$from'] },
        last: { $first: '$$ROOT' },
        unread: { $sum: { $cond: [{ $and: [{ $eq: ['$to', me] }, { $eq: ['$read', false] }] }, 1, 0] } },
      },
    },
    { $sort: { 'last._id': -1 } },
  ]);
  const people = await describePeople(me, { _id: { $in: chats.map((c) => c._id) } }, chats.length || 1);
  const last = await forViewer(chats.map((c) => c.last), me);
  res.json(
    chats.flatMap((chat, i) => {
      const person = people.find((p) => String(p._id) === String(chat._id));
      return person ? [{ person, last: last[i], unread: chat.unread }] : [];
    })
  );
};

// One chat, newest first. ?before= is the oldest message you already have.
const getMessages = async (req, res) => {
  const id = await otherPerson(req);
  const { before } = req.query;
  if (before !== undefined && !mongoose.isValidObjectId(before)) throw new HttpError(400, 'Invalid page');
  const messages = await Message.find({ ...pair(req.user.id, id), ...(before && { _id: { $lt: before } }) })
    .sort({ _id: -1 })
    .limit(PAGE + 1)
    .lean();
  res.json({ messages: await forViewer(messages.slice(0, PAGE), req.user.id), more: messages.length > PAGE });
};

const sendMessage = async (req, res) => {
  const id = await otherPerson(req);
  const { text = '', postId } = req.body || {};
  if (typeof text !== 'string') throw new HttpError(400, 'Invalid message');
  if (postId !== undefined && typeof postId !== 'string') throw new HttpError(400, 'Invalid post');
  if (!text.trim() && !postId) throw new HttpError(400, 'Write a message first');
  if (!(await relationWith(req.user.id, id)).friends) throw new HttpError(403, 'You can only message friends.');
  if (postId) await requireVisiblePost(postId, req.user.id);
  const message = await Message.create({ from: req.user.id, to: id, text, post: postId });
  const [sent] = await forViewer([message.toObject()], req.user.id);
  res.status(201).json(sent);
};

const markRead = async (req, res) => {
  await Message.updateMany({ from: req.params.id, to: req.user.id, read: false }, { $set: { read: true } });
  res.json({ message: 'Marked as read' });
};

// Takes back one of your own messages, for both people
const deleteMessage = async (req, res) => {
  const { deletedCount } = await Message.deleteOne({ _id: req.params.messageId, from: req.user.id, to: req.params.id });
  if (!deletedCount) throw new HttpError(404, 'Message not found');
  res.json({ message: 'Message removed' });
};

module.exports = { getChats, getMessages, sendMessage, markRead, deleteMessage };
