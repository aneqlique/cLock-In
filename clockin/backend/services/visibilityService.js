const Follow = require('../models/Follow');
const Post = require('../models/Post');
const User = require('../models/User');
const { HttpError } = require('../utils/http');
const { blockedIds, followingIds, friendIds, isBlocked, relationWith } = require('./relationService');

// Private accounts' posts are only for themselves and followers they approved.
const canSeePostsOf = async (viewerId, authorId) => {
  if (String(viewerId) === String(authorId)) return true;
  if (await isBlocked(viewerId, authorId)) return false;
  if (!(await User.exists({ _id: authorId, isPrivate: true }))) return true;
  return !!(await Follow.exists({ from: viewerId, to: authorId, status: 'accepted' }));
};

// Authors whose posts the viewer may not see.
const hiddenAuthorIds = async (viewerId) => {
  const [following, blocked] = await Promise.all([followingIds(viewerId), blockedIds(viewerId)]);
  const closed = await User.find({ isPrivate: true, _id: { $nin: [viewerId, ...following] } }).distinct('_id');
  return [...closed, ...blocked];
};

// A hidden post looks the same as one that doesn't exist.
const requireVisiblePost = async (postId, viewerId) => {
  const post = await Post.findById(postId).select('userId audience');
  const visible =
    post &&
    (await canSeePostsOf(viewerId, post.userId)) &&
    (post.audience !== 'friends' ||
      String(post.userId) === String(viewerId) ||
      (await relationWith(viewerId, post.userId)).friends);
  if (!visible) throw new HttpError(404, 'Post not found');
};

// Matches posts whose audience includes the viewer. Older posts have none, which means everyone.
const audienceFilter = async (viewerId) => ({
  $or: [{ audience: { $ne: 'friends' } }, { userId: { $in: [viewerId, ...(await friendIds(viewerId))] } }],
});

// The ones of these posts the viewer may see
const visiblePosts = async (ids, viewerId) =>
  Post.find({ _id: { $in: ids }, userId: { $nin: await hiddenAuthorIds(viewerId) }, ...(await audienceFilter(viewerId)) }).lean();

// Blocked people's comments are left out.
const withoutBlocked = (comments, blocked) => {
  const hidden = new Set(blocked.map(String));
  return comments.filter((c) => !hidden.has(String(c.userId)));
};

module.exports = { canSeePostsOf, hiddenAuthorIds, requireVisiblePost, visiblePosts, audienceFilter, withoutBlocked };
