const mongoose = require('mongoose');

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
  images: [String],
});

// Only links to Apple's own servers, so a post can't make readers' phones load anything else
const appleUrl = (...hosts) => ({
  type: String,
  required: true,
  maxlength: 600,
  validate: {
    validator: (value) => {
      if (!URL.canParse(value)) return false;
      const { protocol, hostname } = new URL(value);
      return protocol === 'https:' && hosts.some((h) => hostname === h || hostname.endsWith(`.${h}`));
    },
    message: 'Pick a song from the search',
  },
});

const PREVIEW_SECONDS = 30;

// A song from Apple's iTunes search, with its 30-second preview
const songSchema = new mongoose.Schema({
  _id: false,
  title: { type: String, required: true, trim: true, maxlength: 300 },
  artist: { type: String, required: true, trim: true, maxlength: 300 },
  artwork: appleUrl('mzstatic.com'),
  preview: appleUrl('itunes.apple.com', 'mzstatic.com'),
  link: appleUrl('music.apple.com', 'itunes.apple.com'),
  // The part of the preview to play, in seconds
  start: {
    type: Number,
    default: 0,
    min: 0,
    validate: { validator(value) { return value + this.length <= PREVIEW_SECONDS; }, message: 'Pick a part inside the preview' },
  },
  length: { type: Number, enum: [5, 10, 15, PREVIEW_SECONDS], default: PREVIEW_SECONDS },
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
  song: songSchema,
  // Just a name the author chose. Coordinates are never stored.
  place: { type: String, trim: true, maxlength: 80 },
  likes: { type: Number, default: 0 },
  likedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  comments: [commentSchema],
  createdAt: { type: Date, default: Date.now }
});

postSchema.index({ 'tasks.taskId': 1 });

module.exports = mongoose.model('Post', postSchema);
