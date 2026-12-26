const mongoose = require('mongoose');

const user = { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true };

// One message between two friends: text, a post, or both. Their order is the order of `_id`.
const messageSchema = new mongoose.Schema({
  from: user,
  to: user,
  text: { type: String, trim: true, maxlength: [1000, 'Messages can be up to 1000 characters'], default: '' },
  post: { type: mongoose.Schema.Types.ObjectId, ref: 'Post' },
  read: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});
messageSchema.index({ from: 1, to: 1, _id: -1 });
messageSchema.index({ to: 1, _id: -1 });

module.exports = mongoose.model('Message', messageSchema);
