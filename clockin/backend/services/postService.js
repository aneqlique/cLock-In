const Post = require('../models/Post');
const Task = require('../models/Task');
const { PREVIEW_SECONDS } = require('../models/extras');
const { notifyTagged } = require('./tagService');
const { HttpError, pick } = require('../utils/http');
const { categorySnapshot } = require('../utils/categories');

const snapshot = (task, user) => ({
  taskTitle: task.taskTitle,
  category: task.category,
  ...categorySnapshot(user, task.category),
  timeRange: task.timeRange,
  images: task.images,
});

// Checks the song and place in a request. Only returns the ones sent; null takes them off.
const readExtras = (body) => {
  const { song, place } = pick(body, ['song', 'place']);
  const extras = {};
  if (song !== undefined) {
    if (song !== null && (typeof song !== 'object' || Array.isArray(song))) throw new HttpError(400, 'Pick a song from the search');
    extras.song = song && pick(song, ['title', 'artist', 'artwork', 'preview', 'link', 'start', 'length']);
  }
  if (place !== undefined) {
    if (place !== null && typeof place !== 'string') throw new HttpError(400, 'Invalid place');
    extras.place = place?.trim() || null;
  }
  const checked = new Post(extras);
  const error = checked.validateSync(['song', 'place']);
  if (error) throw error;
  if (extras.song) {
    extras.song = checked.song.toObject();
    if (extras.song.start + extras.song.length > PREVIEW_SECONDS) throw new HttpError(400, 'Pick a part inside the preview');
  }
  return extras;
};

const setExtras = (post, extras) => {
  for (const [key, value] of Object.entries(extras)) post[key] = value ?? undefined;
};

const groupItem = (task, user) => ({ taskId: task._id, ...snapshot(task, user), description: task.description });

// Creates or refreshes the feed post that mirrors a task.
const publishTask = async (task, user) => {
  const post = (await Post.findOne({ taskId: task._id })) || new Post({ taskId: task._id, userId: user._id });
  post.set({
    username: user.username,
    profilePicture: user.profilePicture || '',
    ...snapshot(task, user),
    description: task.description,
    audience: task.audience || 'everyone',
  });
  const taggedBefore = [...(post.people ?? [])];
  // Undefined on the task means it never had one, so a song put on the post itself stays
  setExtras(post, Object.fromEntries(['song', 'place', 'people'].filter((k) => task[k] !== undefined).map((k) => [k, task[k]])));
  await post.save();
  await notifyTagged(post, taggedBefore);
  return post;
};

const unpublishTask = (taskId) => Post.deleteMany({ taskId });

// Photos in the author's order. Ones that aren't in it, like photos added later, go last.
const arrange = (images, order = []) => {
  const place = (url) => (order.includes(url) ? order.indexOf(url) : order.length);
  return [...images].sort((a, b) => place(a) - place(b));
};

// Puts these tasks in a post of several. The post itself shows the first task and everyone's photos.
const fillGroupPost = (post, items) => {
  // The post's own description is its caption
  const { taskId, description, ...first } = items[0];
  post.set({ ...first, tasks: items, images: arrange(items.flatMap((t) => t.images), post.photoOrder) });
};

const saveGroupPost = async (post, tasks, user) => {
  post.set({ username: user.username, profilePicture: user.profilePicture || '' });
  fillGroupPost(post, tasks.map((t) => groupItem(t, user)));
  return post.save();
};

// Posts of several tasks made before they kept each task's notes get them from the tasks.
const withNotes = async (posts) => {
  const missing = posts.flatMap((p) => p.tasks ?? []).filter((t) => t.description === undefined);
  if (!missing.length) return posts;
  const tasks = await Task.find({ _id: { $in: missing.map((t) => t.taskId) } }).select('description').lean();
  const notes = new Map(tasks.map((t) => [String(t._id), t.description]));
  for (const t of missing) t.description = notes.get(String(t.taskId));
  return posts;
};

// Posts of several tasks follow their tasks: edits show up, and deleted tasks drop out.
const changeInGroups = async (taskId, change) => {
  for (const post of await Post.find({ 'tasks.taskId': taskId })) {
    const items = post.toObject().tasks.flatMap((t) => (String(t.taskId) === String(taskId) ? change : [t]));
    if (items.length) {
      fillGroupPost(post, items);
      await post.save();
    } else {
      await post.deleteOne();
    }
  }
};
const refreshInGroups = (task, user) => changeInGroups(task._id, [groupItem(task, user)]);

// For a deleted task: takes it out of every post.
const forgetTask = async (taskId) => {
  await unpublishTask(taskId);
  await changeInGroups(taskId, []);
};

module.exports = { readExtras, setExtras, withNotes, publishTask, unpublishTask, saveGroupPost, refreshInGroups, forgetTask, arrange };
