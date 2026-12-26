const mongoose = require('mongoose');

// What people write to us, and errors the app sends by itself. Errors carry no account.
const feedbackSchema = new mongoose.Schema({
  kind: { type: String, enum: ['feedback', 'crash'], required: true },
  from: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  text: { type: String, trim: true, required: true, maxlength: 2000 },
  stack: { type: String, maxlength: 4000 },
  app: { type: String, maxlength: 60 },
  closed: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Feedback', feedbackSchema);
