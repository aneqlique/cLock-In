const Post = require('../models/Post');
const Task = require('../models/Task');
const User = require('../models/User');
const { notifyOnce, notifyComment } = require('../services/notificationService');
const { readExtras, setExtras, withNotes, publishTask, unpublishTask, saveGroupPost, arrange } = require('../services/postService');
const { blockedIds, followingIds, friendIds } = require('../services/relationService');
const {
  audienceFilter, canSeePostsOf, hiddenAuthorIds, requireVisiblePost, withoutBlocked,
} = require('../services/visibilityService');
const { TAG_FIELDS, has, readTags, notifyTagged } = require('../services/tagService');
const { dayIn, isTimeZone } = require('../utils/dates');
const { HttpError, pick } = require('../utils/http');

const MAX_COMMENT_LENGTH = 1000;
const MAX_TASKS = 10;
const MAX_CAPTION_LENGTH = 1000;
const MAX_PHOTOS = MAX_TASKS * 10;

const FEED_SCOPES = { following: followingIds, friends: friendIds };

// Posts by this filter as the viewer may see them, newest first
const findPosts = async (filter, viewerId) => {
  const posts = await Post.find({ ...filter, ...(await audienceFilter(viewerId)) })
    .sort({ createdAt: -1 })
    .populate('userId', 'username profilePicture')
    .populate('people', TAG_FIELDS)
    .lean();
  const blocked = await blockedIds(viewerId);
  return (await withNotes(posts)).map((p) => ({
    ...p,
    comments: withoutBlocked(p.comments, blocked),
    people: (p.people ?? []).filter((x) => !has(blocked, x._id)),
  }));
};

// The feed (?scope=following or friends narrows it), one person's posts with ?userId=, or the ones you're tagged in with ?tagged=me
const getPosts = async (req, res) => {
  const { userId, scope, tagged } = req.query;
  let filter;
  if (tagged === 'me') {
    filter = { people: req.user.id, userId: { $nin: await hiddenAuthorIds(req.user.id) } };
  } else if (userId === undefined) {
    filter = { userId: { $nin: await hiddenAuthorIds(req.user.id) } };
    const narrow = Object.hasOwn(FEED_SCOPES, scope) && FEED_SCOPES[scope];
    if (narrow) filter.userId.$in = await narrow(req.user.id);
  } else {
    if (typeof userId !== 'string') throw new HttpError(400, 'Invalid userId');
    if (!(await canSeePostsOf(req.user.id, userId))) return res.json([]);
    filter = { userId };
  }
  res.json(await findPosts(filter, req.user.id));
};

const getPost = async (req, res) => {
  await requireVisiblePost(req.params.postId, req.user.id);
  const [post] = await findPosts({ _id: req.params.postId }, req.user.id);
  if (!post) throw new HttpError(404, 'Post not found');
  res.json(post);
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

const checkPhotoOrder = (order) => {
  if (!Array.isArray(order) || order.length > MAX_PHOTOS || !order.every((url) => typeof url === 'string')) throw new HttpError(400, 'Invalid photo order');
  return order;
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
  const { caption = '', audience, photoOrder = [] } = req.body || {};
  const tasks = await pickedTasks(req.body || {}, req.user.id);
  const user = await User.findById(req.user.id);
  if (!user) throw new HttpError(404, 'User not found');
  const people = await readTags(req.body, req.user.id);
  const post = new Post({ userId: user._id, description: checkCaption(caption), audience, people, photoOrder: checkPhotoOrder(photoOrder) });
  setExtras(post, readExtras(req.body));
  await saveGroupPost(post, tasks, user);
  await notifyTagged(post);
  res.status(201).json(post);
};

const ownPost = async (req) => {
  const post = await Post.findOne({ _id: req.params.postId, userId: req.user.id });
  if (!post) throw new HttpError(404, 'Post not found');
  return post;
};

// Changes who sees a post, its song, place and people and, for posts of several tasks, the caption, tasks and order of the photos.
const updatePost = async (req, res) => {
  const post = await ownPost(req);
  const updates = pick(req.body, ['audience', 'caption', 'taskIds', 'photoOrder']);
  if ('audience' in updates) post.audience = updates.audience;
  const extras = readExtras(req.body);
  const taggedBefore = [...(post.people ?? [])];
  const people = await readTags(req.body, req.user.id, taggedBefore);
  if (people) extras.people = people;
  setExtras(post, extras);

  if (!post.tasks.length) {
    if ('caption' in updates || 'taskIds' in updates || 'photoOrder' in updates) throw new HttpError(400, 'Edit this entry in your Journal instead');
    await post.save();
    await Task.updateOne({ _id: post.taskId, user: req.user.id }, { $set: { audience: post.audience, ...extras } });
    await notifyTagged(post, taggedBefore);
    return res.json(post);
  }

  if ('caption' in updates) post.description = checkCaption(updates.caption);
  if ('photoOrder' in updates) {
    post.photoOrder = checkPhotoOrder(updates.photoOrder);
    post.images = arrange(post.tasks.flatMap((t) => t.images), post.photoOrder);
  }
  if ('taskIds' in updates) {
    await saveGroupPost(post, await pickedTasks(req.body, req.user.id), await User.findById(req.user.id));
  } else {
    await post.save();
  }
  await notifyTagged(post, taggedBefore);
  res.json(post);
};

// Takes your own tag off someone's post
const removeMyTag = async (req, res) => {
  await requireVisiblePost(req.params.postId, req.user.id);
  const post = await Post.findOneAndUpdate({ _id: req.params.postId }, { $pull: { people: req.user.id } });
  // The Journal entry it mirrors, so the tag doesn't come back with the next edit
  if (post?.taskId) await Task.updateOne({ _id: post.taskId }, { $pull: { people: req.user.id } });
  res.json({ message: 'Tag removed' });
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
  getPosts, getPost, removeMyTag, createOrUpdatePost, createGroupPost, updatePost, deletePost, toggleLike, addComment, getComments,
};
