const Message = require('../models/Message');
const Moment = require('../models/Moment');
const Post = require('../models/Post');
const Task = require('../models/Task');
const User = require('../models/User');

// Takes down what was reported. A reported person is suspended: they can't log in until that's undone.
const takeDown = async ({ kind, target, post }) => {
  if (kind === 'post') {
    const found = await Post.findByIdAndDelete(target);
    // Otherwise the next edit of the task would share it again
    if (found?.taskId) await Task.updateOne({ _id: found.taskId }, { $set: { setPublic: false } });
  }
  if (kind === 'comment') await Post.updateOne({ _id: post }, { $pull: { comments: { _id: target } } });
  if (kind === 'moment') await Moment.deleteOne({ _id: target });
  if (kind === 'message') await Message.deleteOne({ _id: target });
  if (kind === 'person') await User.updateOne({ _id: target }, { $set: { suspended: true } });
};

module.exports = { takeDown };
