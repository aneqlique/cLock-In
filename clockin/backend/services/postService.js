const Post = require('../models/Post');
const { categorySnapshot } = require('../utils/categories');

const snapshot = (task, user) => ({
  taskTitle: task.taskTitle,
  category: task.category,
  ...categorySnapshot(user, task.category),
  timeRange: task.timeRange,
  images: task.images,
});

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
  return post.save();
};

const unpublishTask = (taskId) => Post.deleteMany({ taskId });

// Puts these tasks in a post of several. The post itself shows the first task and everyone's photos.
const fillGroupPost = (post, items) => {
  const { taskId, ...first } = items[0];
  post.set({ ...first, tasks: items, images: items.flatMap((t) => t.images) });
};

const saveGroupPost = async (post, tasks, user) => {
  post.set({ username: user.username, profilePicture: user.profilePicture || '' });
  fillGroupPost(post, tasks.map((t) => ({ taskId: t._id, ...snapshot(t, user) })));
  return post.save();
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
const refreshInGroups = (task, user) => changeInGroups(task._id, [{ taskId: task._id, ...snapshot(task, user) }]);

// For a deleted task: takes it out of every post.
const forgetTask = async (taskId) => {
  await unpublishTask(taskId);
  await changeInGroups(taskId, []);
};

module.exports = { publishTask, unpublishTask, saveGroupPost, refreshInGroups, forgetTask };
