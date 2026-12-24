const Post = require('../models/Post');
const { categorySnapshot } = require('../utils/categories');

// Creates or refreshes the feed post that mirrors a task.
const publishTask = async (task, user) => {
  const post = (await Post.findOne({ taskId: task._id })) || new Post({ taskId: task._id, userId: user._id });
  post.set({
    username: user.username,
    profilePicture: user.profilePicture || '',
    taskTitle: task.taskTitle,
    category: task.category,
    ...categorySnapshot(user, task.category),
    timeRange: task.timeRange,
    description: task.description,
    images: task.images,
  });
  return post.save();
};

const unpublishTask = (taskId) => Post.deleteMany({ taskId });

module.exports = { publishTask, unpublishTask };
