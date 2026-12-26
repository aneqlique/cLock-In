const mongoose = require('mongoose');

// The latest code sent to someone who forgot their password. MongoDB removes it by itself later.
const passwordResetSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  codeHash: { type: String, required: true },
  tries: { type: Number, default: 0 },
  sentAt: { type: Date, required: true, expires: 24 * 60 * 60 },
});

module.exports = mongoose.model('PasswordReset', passwordResetSchema);
