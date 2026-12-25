const Block = require('../models/Block');
const Follow = require('../models/Follow');
const Post = require('../models/Post');
const User = require('../models/User');
const { notifyOnce } = require('../services/notificationService');
const {
  PUBLIC_FIELDS, pair, isBlocked, blockedIds, followingIds, followerIds, friendIds, relationWith, describePeople,
} = require('../services/relationService');
const { statusesOf } = require('../services/statusService');
const { audienceFilter, canSeePostsOf } = require('../services/visibilityService');
const { HttpError } = require('../utils/http');

const MIN_SEARCH_LENGTH = 2;

// Someone who blocked you looks the same as someone who doesn't exist.
const findPerson = async (req) => {
  const { id } = req.params;
  const user = await User.findById(id).select(PUBLIC_FIELDS).lean();
  if (!user || (await Block.exists({ from: id, to: req.user.id }))) throw new HttpError(404, 'User not found');
  return user;
};

const requireOther = (req) => {
  if (req.params.id === req.user.id) throw new HttpError(400, "You can't do that with your own account.");
};

const sendRelation = async (req, res) => res.json({ relation: await relationWith(req.user.id, req.params.id) });

const search = async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim().replace(/^@/, '').slice(0, 50) : '';
  if (q.length < MIN_SEARCH_LENGTH) return res.json([]);
  const starts = new RegExp(`^${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i');
  const [first, ...rest] = q.split(/\s+/).map((w) => new RegExp(`^${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i'));
  const names = [{ username: starts }, { firstName: starts }, { lastName: starts }];
  if (rest.length) names.push({ firstName: first, lastName: rest[rest.length - 1] });
  const hidden = await blockedIds(req.user.id);
  res.json(await describePeople(req.user.id, { _id: { $nin: [req.user.id, ...hidden] }, $or: names }, 20));
};

const getPerson = async (req, res) => {
  const user = await findPerson(req);
  const { id } = req.params;
  const [relation, canSeePosts, followers, following, friends, posts] = await Promise.all([
    relationWith(req.user.id, id),
    canSeePostsOf(req.user.id, id),
    Follow.countDocuments({ to: id, status: 'accepted' }),
    Follow.countDocuments({ from: id, status: 'accepted' }),
    friendIds(id),
    Post.countDocuments({ userId: id, ...(await audienceFilter(req.user.id)) }),
  ]);
  // Only friends see what you're up to
  const status = relation.friends ? (await statusesOf([id])).get(String(id)) ?? null : null;
  res.json({ ...user, status, relation, canSeePosts, counts: { followers, following, friends: friends.length, posts } });
};

// Someone's followers, following or friends. Private accounts only show theirs to followers.
const listOf = (getIds) => async (req, res) => {
  await findPerson(req);
  if (!(await canSeePostsOf(req.user.id, req.params.id))) throw new HttpError(403, 'This account is private.');
  const [ids, hidden] = await Promise.all([getIds(req.params.id), blockedIds(req.user.id)]);
  res.json(await describePeople(req.user.id, { _id: { $in: ids, $nin: hidden } }));
};

const getRequests = async (req, res) => {
  const ids = await Follow.find({ to: req.user.id, status: 'pending' }).distinct('from');
  res.json(await describePeople(req.user.id, { _id: { $in: ids } }));
};

const getBlocked = async (req, res) => {
  const ids = await Block.find({ from: req.user.id }).distinct('to');
  res.json(await describePeople(req.user.id, { _id: { $in: ids } }));
};

const follow = async (req, res) => {
  requireOther(req);
  const person = await findPerson(req);
  if (await isBlocked(req.user.id, person._id)) throw new HttpError(400, 'Unblock this person first.');
  // Following twice changes nothing.
  const { upsertedCount } = await Follow.updateOne(
    { from: req.user.id, to: person._id },
    { $setOnInsert: { status: person.isPrivate ? 'pending' : 'accepted' } },
    { upsert: true }
  );
  // Requests to private accounts have their own list.
  if (upsertedCount && !person.isPrivate) await notifyOnce({ to: person._id, from: req.user.id, kind: 'follow' });
  await sendRelation(req, res);
};

// Also cancels a request.
const unfollow = async (req, res) => {
  await Follow.deleteOne({ from: req.user.id, to: req.params.id });
  await sendRelation(req, res);
};

const acceptRequest = async (req, res) => {
  const accepted = await Follow.findOneAndUpdate(
    { from: req.params.id, to: req.user.id, status: 'pending' },
    { $set: { status: 'accepted' } }
  );
  if (!accepted) throw new HttpError(404, 'That request is no longer there.');
  await notifyOnce({ to: accepted.from, from: req.user.id, kind: 'accepted' });
  await sendRelation(req, res);
};

// Declines a request, or removes a follower. They aren't told.
const removeFollower = async (req, res) => {
  await Follow.deleteOne({ from: req.params.id, to: req.user.id });
  await sendRelation(req, res);
};

const block = async (req, res) => {
  requireOther(req);
  const person = await findPerson(req);
  await Block.updateOne({ from: req.user.id, to: person._id }, {}, { upsert: true });
  await Follow.deleteMany(pair(req.user.id, person._id));
  await sendRelation(req, res);
};

const unblock = async (req, res) => {
  await Block.deleteOne({ from: req.user.id, to: req.params.id });
  await sendRelation(req, res);
};

module.exports = {
  search, getPerson, getRequests, getBlocked, follow, unfollow, acceptRequest, removeFollower, block, unblock,
  getFollowers: listOf(followerIds),
  getFollowing: listOf(followingIds),
  getFriends: listOf(friendIds),
};
