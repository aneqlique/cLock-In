const Post = require('../models/Post');
const Task = require('../models/Task');
const User = require('../models/User');
const { publishTask, unpublishTask } = require('../services/postService');
const { canSeePostsOf, hiddenAuthorIds, requireVisiblePost } = require('../services/visibilityService');
const { HttpError } = require('../utils/http');

const MAX_COMMENT_LENGTH = 1000;

// The feed, or one person's posts with ?userId=
const getPosts = async (req, res) => {
  const { userId } = req.query;
  let filter;
  if (userId === undefined) {
    filter = { userId: { $nin: await hiddenAuthorIds(req.user.id) } };
  } else {
    if (typeof userId !== 'string') throw new HttpError(400, 'Invalid userId');
    if (!(await canSeePostsOf(req.user.id, userId))) return res.json([]);
    filter = { userId };
  }
  const posts = await Post.find(filter)
    .sort({ createdAt: -1 })
    .populate('userId', 'username profilePicture')
    .lean();
  res.json(posts);
};

// Share a task to the feed, or take it off
const createOrUpdatePost = async (req, res) => {
  const { taskId, setPublic } = req.body || {};
  if (typeof taskId !== 'string') throw new HttpError(400, 'taskId is required');

  const task = await Task.findOneAndUpdate(
    { _id: taskId, user: req.user.id },
    { $set: { setPublic: setPublic === true } },
    { new: true }
  );
  if (!task) throw new HttpError(404, 'Task not found');

  if (!task.setPublic) {
    await unpublishTask(task._id);
    return res.json({ message: 'Post removed' });
  }

  const user = await User.findById(req.user.id);
  if (!user) throw new HttpError(404, 'User not found');
  const post = await publishTask(task, user);
  res.json({ message: 'Post created/updated', post });
};

// Like or unlike. Each step is atomic, so quick double taps can't skew the count.
const toggleLike = async (req, res) => {
  const { postId } = req.params;
  const userId = req.user.id;
  await requireVisiblePost(postId, userId);

  const post =
    (await Post.findOneAndUpdate(
      { _id: postId, likedBy: userId },
      { $pull: { likedBy: userId }, $inc: { likes: -1 } },
      { new: true }
    )) ||
    (await Post.findOneAndUpdate(
      { _id: postId, likedBy: { $ne: userId } },
      { $addToSet: { likedBy: userId }, $inc: { likes: 1 } },
      { new: true }
    ));
  if (!post) throw new HttpError(404, 'Post not found');

  res.json({ message: 'Like toggled', likes: post.likes, likedBy: post.likedBy });
};

const addComment = async (req, res) => {
  const comment = typeof req.body?.comment === 'string' ? req.body.comment.trim() : '';
  if (!comment) throw new HttpError(400, 'Comment cannot be empty');
  if (comment.length > MAX_COMMENT_LENGTH) {
    throw new HttpError(400, `Comments can be up to ${MAX_COMMENT_LENGTH} characters`);
  }

  await requireVisiblePost(req.params.postId, req.user.id);
  const user = await User.findById(req.user.id);
  if (!user) throw new HttpError(404, 'User not found');

  const post = await Post.findByIdAndUpdate(
    req.params.postId,
    {
      $push: {
        comments: { userId: user._id, username: user.username, profilePicture: user.profilePicture || '', comment },
      },
    },
    { new: true }
  );
  if (!post) throw new HttpError(404, 'Post not found');
  res.json({ message: 'Comment added', comments: post.comments });
};

const getComments = async (req, res) => {
  await requireVisiblePost(req.params.postId, req.user.id);
  const post = await Post.findById(req.params.postId).select('comments');
  if (!post) throw new HttpError(404, 'Post not found');
  res.json(post.comments);
};

module.exports = { getPosts, createOrUpdatePost, toggleLike, addComment, getComments };
