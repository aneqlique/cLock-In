const Block = require('../models/Block');
const Follow = require('../models/Follow');
const User = require('../models/User');

// The only fields other people may see.
const PUBLIC_FIELDS = 'username firstName lastName profilePicture bio isPrivate';

const pair = (a, b) => ({ $or: [{ from: a, to: b }, { from: b, to: a }] });
const isBlocked = async (a, b) => !!(await Block.exists(pair(a, b)));

// Everyone this user blocked or was blocked by.
const blockedIds = async (userId) => {
  const [blocked, blockers] = await Promise.all([
    Block.find({ from: userId }).distinct('to'),
    Block.find({ to: userId }).distinct('from'),
  ]);
  return [...blocked, ...blockers];
};

const followingIds = (userId) => Follow.find({ from: userId, status: 'accepted' }).distinct('to');
const followerIds = (userId) => Follow.find({ to: userId, status: 'accepted' }).distinct('from');

// Friends follow each other.
const friendIds = async (userId) =>
  Follow.find({ to: userId, status: 'accepted', from: { $in: await followingIds(userId) } }).distinct('from');

// How the viewer relates to each of these people, by id.
const relationsWith = async (viewerId, ids) => {
  const [mine, theirs, blocks] = await Promise.all([
    Follow.find({ from: viewerId, to: { $in: ids } }).lean(),
    Follow.find({ to: viewerId, from: { $in: ids } }).lean(),
    Block.find({ from: viewerId, to: { $in: ids } }).lean(),
  ]);
  const byId = (list, key) => new Map(list.map((f) => [String(f[key]), f.status]));
  const out = byId(mine, 'to');
  const back = byId(theirs, 'from');
  const blocked = new Set(blocks.map((b) => String(b.to)));
  return new Map(
    ids.map(String).map((id) => {
      const following = out.get(id) || 'none';
      const followsYou = back.get(id) || 'none';
      return [id, {
        following, // 'none' | 'pending' | 'accepted'
        followsYou, // the same, the other way around
        friends: following === 'accepted' && followsYou === 'accepted',
        blocked: blocked.has(id),
      }];
    })
  );
};

const relationWith = async (viewerId, id) => (await relationsWith(viewerId, [id])).get(String(id));

// Public profiles plus the viewer's relation to each.
const describePeople = async (viewerId, filter, limit = 200) => {
  const users = await User.find(filter).select(PUBLIC_FIELDS).sort({ username: 1 }).limit(limit).lean();
  const relations = await relationsWith(viewerId, users.map((u) => u._id));
  return users.map((u) => ({ ...u, relation: relations.get(String(u._id)) }));
};

module.exports = {
  PUBLIC_FIELDS, pair, isBlocked, blockedIds, followingIds, followerIds, friendIds, relationWith, describePeople,
};
