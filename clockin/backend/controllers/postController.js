const Post = require('../models/Post');
const Task = require('../models/Task');
const User = require('../models/User');
const { notifyOnce, notifyComment } = require('../services/notificationService');
const { readExtras, setExtras, withNotes, publishTask, unpublishTask, saveGroupPost } = require('../services/postService');
const { blockedIds, followingIds, friendIds } = require('../services/relationService');
const {
  audienceFilter, canSeePostsOf, hiddenAuthorIds, requireVisiblePost, withoutBlocked,
} = require('../services/visibilityService');
const { dayIn, isTimeZone } = require('../utils/dates');
const { HttpError, pick } = require('../utils/http');

const MAX_COMMENT_LENGTH = 1000;
const MAX_TASKS = 10;
const MAX_CAPTION_LENGTH = 1000;

const FEED_SCOPES = { following: followingIds, friends: friendIds };

// The feed (?scope=following or friends narrows it), or one person's posts with ?userId=
const getPosts = async (req, res) => {
  const { userId, scope } = req.query;
  let filter;
  if (userId === undefined) {
    filter = { userId: { $nin: await hiddenAuthorIds(req.user.id) } };
    const narrow = Object.hasOwn(FEED_SCOPES, scope) && FEED_SCOPES[scope];
    if (narrow) filter.userId.$in = await narrow(req.user.id);
  } else {
    if (typeof userId !== 'string') throw new HttpError(400, 'Invalid userId');
    if (!(await canSeePostsOf(req.user.id, userId))) return res.json([]);
    filter = { userId };
  }
  const posts = await Post.find({ ...filter, ...(await audienceFilter(req.user.id)) })
    .sort({ createdAt: -1 })
    .populate('userId', 'username profilePicture')
    .lean();
  const blocked = await blockedIds(req.user.id);
  res.json((await withNotes(posts)).map((p) => ({ ...p, comments: withoutBlocked(p.comments, blocked) })));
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

const checkCaption = (caption) => {
  if (typeof caption !== 'string') throw new HttpError(400, 'Invalid caption');
  if (caption.trim().length > MAX_CAPTION_LENGTH) {
    throw new HttpError(400, `Captions can be up to ${MAX_CAPTION_LENGTH} characters`);
  }
  return caption.trim();
};

// The user's own finished tasks, in the order they were picked. They must share a Journal day.
const pickedTasks = async ({ taskIds, timeZone }, userId) => {
  if (!Array.isArray(taskIds) || !taskIds.every((id) => typeof id === 'string')) throw new HttpError(400, 'Pick at least one task');
  const ids = [...new Set(taskIds)];
  if (!ids.length) throw new HttpError(400, 'Pick at least one task');
  if (ids.length > MAX_TASKS) throw new HttpError(400, `A post can have up to ${MAX_TASKS} tasks`);
  const tasks = await Task.find({ _id: { $in: ids }, user: userId, status: 'completed' });
  if (tasks.length !== ids.length) throw new HttpError(400, 'Only your own finished tasks can be posted');
  if (!isTimeZone(timeZone)) throw new HttpError(400, 'Update the app to post several tasks');
  const days = new Set(tasks.map((t) => dayIn(t.completedAt ?? t.updatedAt, timeZone)));
  if (days.size > 1) throw new HttpError(400, 'A post can only have tasks from one day');
  return ids.map((id) => tasks.find((t) => String(t._id) === id));
};

// One post with several finished tasks
const createGroupPost = async (req, res) => {
  const { caption = '', audience } = req.body || {};
  const tasks = await pickedTasks(req.body || {}, req.user.id);
  const user = await User.findById(req.user.id);
  if (!user) throw new HttpError(404, 'User not found');
  const post = new Post({ userId: user._id, description: checkCaption(caption), audience });
  setExtras(post, readExtras(req.body));
  res.status(201).json(await saveGroupPost(post, tasks, user));
};

const ownPost = async (req) => {
  const post = await Post.findOne({ _id: req.params.postId, userId: req.user.id });
  if (!post) throw new HttpError(404, 'Post not found');
  return post;
};

// Changes who sees a post, its song and place and, for posts of several tasks, the caption and tasks.
const updatePost = async (req, res) => {
  const post = await ownPost(req);
  const updates = pick(req.body, ['audience', 'caption', 'taskIds']);
  if ('audience' in updates) post.audience = updates.audience;
  const extras = readExtras(req.body);
  setExtras(post, extras);

  if (!post.tasks.length) {
    if ('caption' in updates || 'taskIds' in updates) throw new HttpError(400, 'Edit this entry in your Journal instead');
    await post.save();
    await Task.updateOne({ _id: post.taskId, user: req.user.id }, { $set: { audience: post.audience, ...extras } });
    return res.json(post);
  }

  if ('caption' in updates) post.description = checkCaption(updates.caption);
  if (!('taskIds' in updates)) return res.json(await post.save());
  const tasks = await pickedTasks(req.body, req.user.id);
  res.json(await saveGroupPost(post, tasks, await User.findById(req.user.id)));
};

// Takes a post down. Its tasks stay in the Journal.
const deletePost = async (req, res) => {
  const post = await ownPost(req);
  if (post.taskId) await Task.updateOne({ _id: post.taskId, user: req.user.id }, { $set: { setPublic: false } });
  await post.deleteOne();
  res.json({ message: 'Post removed' });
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

  if (post.likedBy.some((id) => String(id) === String(userId))) {
    await notifyOnce({ to: post.userId, from: userId, kind: 'like', post: post._id });
  }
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
  await notifyComment({ to: post.userId, from: user._id, post: post._id, text: comment });
  res.json({ message: 'Comment added', comments: withoutBlocked(post.comments, await blockedIds(req.user.id)) });
};

const getComments = async (req, res) => {
  await requireVisiblePost(req.params.postId, req.user.id);
  const post = await Post.findById(req.params.postId).select('comments');
  if (!post) throw new HttpError(404, 'Post not found');
  res.json(withoutBlocked(post.comments, await blockedIds(req.user.id)));
};

module.exports = {
  getPosts, createOrUpdatePost, createGroupPost, updatePost, deletePost, toggleLike, addComment, getComments,
};
