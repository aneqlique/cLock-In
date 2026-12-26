const mongoose = require('mongoose');
const { songSchema, placeField, peopleField } = require('./extras');

const commentSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  username: { type: String, required: true },
  profilePicture: { type: String, default: '' },
  comment: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

// One finished task inside a post of several, copied so the feed can show it
const postTaskSchema = new mongoose.Schema({
  _id: false,
  taskId: { type: mongoose.Schema.Types.ObjectId, ref: 'Task', required: true },
  taskTitle: { type: String, required: true },
  category: { type: String, required: true },
  categoryLabel: { type: String, default: '' },
  categoryColor: { type: Number },
  categoryIcon: { type: String, default: '' },
  timeRange: { type: String, required: true },
  description: { type: String },
  images: [String],
});

const postSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  // The task it mirrors. Posts of several tasks list them in `tasks` instead,
  // and the fields below describe the first one.
  taskId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Task',
    index: true,
    required() { return !this.tasks?.length; },
  },
  tasks: [postTaskSchema],
  // Friends follow each other. Older posts have no audience, which means everyone.
  audience: { type: String, enum: ['everyone', 'friends'], default: 'everyone' },
  username: { type: String, required: true },
  profilePicture: { type: String, default: '' },
  taskTitle: { type: String, required: true },
  category: { type: String, required: true },
  // Snapshot of the author's category name/tint so other users can display it
  categoryLabel: { type: String, default: '' },
  categoryColor: { type: Number },
  categoryIcon: { type: String, default: '' },
  timeRange: { type: String, required: true },
  description: { type: String },
  images: [String],
  // The author's own order for the photos of a post of several tasks
  photoOrder: [String],
  song: songSchema,
  place: placeField,
  people: peopleField,
  likes: { type: Number, default: 0 },
  likedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  comments: [commentSchema],
  createdAt: { type: Date, default: Date.now }
});

postSchema.index({ 'tasks.taskId': 1 });

module.exports = mongoose.model('Post', postSchema);
