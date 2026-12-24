const mongoose = require('mongoose');

const user = { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true };

// `from` follows `to`. Pending ones are requests to a private account.
const followSchema = new mongoose.Schema({
  from: user,
  to: user,
  status: { type: String, enum: ['pending', 'accepted'], required: true },
}, { timestamps: true });

followSchema.index({ from: 1, to: 1 }, { unique: true });
followSchema.index({ to: 1, status: 1 });

module.exports = mongoose.model('Follow', followSchema);
