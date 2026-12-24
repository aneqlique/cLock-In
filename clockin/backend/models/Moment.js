const mongoose = require('mongoose');
const { isDateString } = require('../utils/dates');

// A quick photo of what someone is doing right now, for friends only
const momentSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  taskId: { type: mongoose.Schema.Types.ObjectId, ref: 'Task', required: true, index: true },
  // Copied from the task, so it still reads well if the task changes
  taskTitle: { type: String, required: true },
  category: { type: String, required: true },
  categoryLabel: { type: String, default: '' },
  categoryColor: { type: Number },
  categoryIcon: { type: String, default: '' },
  image: { type: String, required: true, maxlength: 600, match: [/^https?:\/\//, 'Invalid photo'] },
  note: { type: String, trim: true, maxlength: 80 },
  // The sender's local day, for streaks
  date: { type: String, required: true, validate: { validator: isDateString, message: 'Invalid date' } },
  createdAt: { type: Date, default: Date.now },
});
momentSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('Moment', momentSchema);
