const mongoose = require('mongoose');
const { dateField } = require('../utils/dates');

// The saved rule behind a repeating task. Each day's own task is created from it.
const seriesSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  taskTitle: { type: String, required: true },
  category: { type: String, required: true, trim: true, maxlength: 40, default: 'self' },
  timeRange: { type: String, required: true },
  description: { type: String },
  alarm: {
    enabled: { type: Boolean, default: false },
    minutesBefore: { type: Number, enum: [5, 10, 30, 60], default: 10 },
  },
  // ISO weekdays: 1 = Monday … 7 = Sunday
  days: {
    type: [{ type: Number, enum: [1, 2, 3, 4, 5, 6, 7] }],
    validate: { validator: (v) => v.length > 0 && v.length <= 7, message: 'Pick at least one day' },
  },
  startDate: dateField({ required: true }),
  endDate: dateField({ default: null }),
  // Days the user deleted on their own, so they aren't created again
  skipDates: { type: [String], default: [] },
}, { timestamps: true });

module.exports = mongoose.model('Series', seriesSchema);
