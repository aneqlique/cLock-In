const mongoose = require('mongoose');

const REASONS = ['spam', 'bullying', 'sexual', 'violence', 'self-harm', 'other'];
const KINDS = ['post', 'comment', 'moment', 'message', 'person'];

// Something a person asked us to look at. Read them with `npm run reports`.
const reportSchema = new mongoose.Schema({
  from: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  about: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  kind: { type: String, enum: KINDS, required: true },
  target: { type: mongoose.Schema.Types.ObjectId, required: true },
  /** For comments */
  post: { type: mongoose.Schema.Types.ObjectId, ref: 'Post' },
  reason: { type: String, enum: { values: REASONS, message: 'Pick a reason' }, required: true },
  details: { type: String, trim: true, maxlength: 500, default: '' },
  // What it said at the time, in case it's changed afterwards
  text: { type: String, default: '' },
  images: [String],
  closed: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});
// Reporting the same thing twice updates the first report
reportSchema.index({ from: 1, kind: 1, target: 1 }, { unique: true });

module.exports = mongoose.model('Report', reportSchema);
module.exports.KINDS = KINDS;
module.exports.REASONS = REASONS;
