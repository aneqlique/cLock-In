const Follow = require('../models/Follow');
const Moment = require('../models/Moment');
const Notification = require('../models/Notification');
const Post = require('../models/Post');
const { blockedIds, friendIds } = require('./relationService');

const LIMIT = 100;
const MAX_TEXT = 140;

// A notification must never make the action it's about fail.
const quietly = (action) => async (...args) => {
  try {
    await action(...args);
  } catch (e) {
    console.error('Notification failed', e.message);
  }
};

// One per person and thing, however often it's undone and done again
const notifyOnce = quietly(async ({ to, from, kind, ...about }) => {
  if (String(to) === String(from)) return;
  await Notification.updateOne({ to, from, kind, ...about }, {}, { upsert: true, setDefaultsOnInsert: true });
});

const notifyComment = quietly(async ({ to, from, post, text }) => {
  if (String(to) === String(from)) return;
  const short = [...text].length > MAX_TEXT / 2 ? `${[...text].slice(0, MAX_TEXT / 2 - 1).join('')}…` : text;
  await Notification.create({ to, from, kind: 'comment', post, text: short });
});

const notifyFriends = quietly(async (from, moment) => {
  const friends = await friendIds(from);
  await Notification.insertMany(friends.map((to) => ({ to, from, kind: 'moment', moment })));
});

const idsOf = (list) => new Set(list.map(String));

// Only what still holds: undone follows and likes, deleted posts and moments, and blocked people are left out.
const notificationsFor = async (user) => {
  const id = String(user._id);
  const settings = user.notificationSettings;
  const filter = { to: id, from: { $nin: await blockedIds(id) } };
  if (settings?.enabled === false || settings?.socialInteractions === false) filter.kind = { $nin: ['like', 'comment'] };
  const list = await Notification.find(filter)
    .sort({ createdAt: -1 })
    .limit(LIMIT)
    .populate('from', 'username firstName lastName profilePicture')
    .lean();

  const about = (kind) => list.filter((n) => n.kind === kind && n.from);
  const [followers, following, friends, posts, moments] = await Promise.all([
    Follow.find({ to: id, status: 'accepted', from: { $in: about('follow').map((n) => n.from._id) } }).distinct('from').then(idsOf),
    Follow.find({ from: id, status: 'accepted', to: { $in: about('accepted').map((n) => n.from._id) } }).distinct('to').then(idsOf),
    friendIds(id).then(idsOf),
    Post.find({ _id: { $in: list.map((n) => n.post).filter(Boolean) } }).select('taskTitle images likedBy people').lean(),
    Moment.find({ _id: { $in: list.map((n) => n.moment).filter(Boolean) } }).select('taskTitle image').lean(),
  ]);
  const find = (all, ref) => all.find((x) => String(x._id) === String(ref));

  return list.flatMap((n) => {
    if (!n.from) return [];
    const { to, __v, post: postId, moment: momentId, ...rest } = n;
    const person = String(n.from._id);
    if (n.kind === 'follow') return followers.has(person) ? [rest] : [];
    if (n.kind === 'accepted') return following.has(person) ? [rest] : [];
    if (n.kind === 'moment') {
      const moment = friends.has(person) && find(moments, momentId);
      return moment ? [{ ...rest, momentId, title: moment.taskTitle, image: moment.image }] : [];
    }
    const post = find(posts, postId);
    if (n.kind === 'tag' && (!friends.has(person) || !post?.people?.some((p) => String(p) === id))) return [];
    if (!post || (n.kind === 'like' && !post.likedBy.some((liker) => String(liker) === person))) return [];
    return [{ ...rest, postId, title: post.taskTitle, image: post.images[0] }];
  });
};

module.exports = { notifyOnce, notifyComment, notifyFriends, notificationsFor };
