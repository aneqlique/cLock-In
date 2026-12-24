const Post = require('../models/Post');
const User = require('../models/User');
const { HttpError } = require('../utils/http');

// Private accounts' posts are only visible to themselves for now.
// When followers arrive, approved followers get added here.
const canSeePostsOf = async (viewerId, authorId) =>
  String(viewerId) === String(authorId) || !(await User.exists({ _id: authorId, isPrivate: true }));

const hiddenAuthorIds = (viewerId) => User.find({ isPrivate: true, _id: { $ne: viewerId } }).distinct('_id');

// A hidden post looks the same as one that doesn't exist.
const requireVisiblePost = async (postId, viewerId) => {
  const post = await Post.findById(postId).select('userId');
  if (!post || !(await canSeePostsOf(viewerId, post.userId))) throw new HttpError(404, 'Post not found');
};

module.exports = { canSeePostsOf, hiddenAuthorIds, requireVisiblePost };
