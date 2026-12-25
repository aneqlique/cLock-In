const mongoose = require('mongoose');

const user = { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true };
const KEPT_DAYS = 60;

// Something `from` did that `to` should know about
const notificationSchema = new mongoose.Schema({
  to: user,
  from: user,
  // follow: started following you; accepted: let you follow them; tag: tagged you in a post
  kind: { type: String, enum: ['follow', 'accepted', 'like', 'comment', 'moment', 'tag'], required: true },
  post: { type: mongoose.Schema.Types.ObjectId, ref: 'Post' },
  moment: { type: mongoose.Schema.Types.ObjectId, ref: 'Moment' },
  // Start of the comment
  text: { type: String, maxlength: 140 },
  read: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now, expires: KEPT_DAYS * 24 * 60 * 60 },
});
notificationSchema.index({ to: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
