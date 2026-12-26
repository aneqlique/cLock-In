const mongoose = require('mongoose');
const { songSchema, placeField, peopleField } = require('./extras');
const { dateField } = require('../utils/dates');

const taskSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  // The user's local day this task sits on; older tasks fall back to createdAt
  date: dateField(),
  // Set when the task came from a repeating rule
  series: { type: mongoose.Schema.Types.ObjectId, ref: 'Series' },
  taskTitle: { type: String, required: true },
  // Key of one of the owner's categories (User.categories[].key)
  category: { type: String, required: true, trim: true, maxlength: 40, default: 'self' },
  timeRange: { type: String, required: true },
  description: { type: String },
  status: { type: String, enum: ['pending', 'completed'], default: 'pending' },
  images: { 
    type: [String], 
    default: [],
    validate: {
      validator: function(v) {
        return v.length <= 10;
      },
      message: 'Cannot upload more than 10 images per task'
    }
  },
  setPublic: { type: Boolean, default: false },
  // Who sees it once it's shared
  audience: { type: String, enum: ['everyone', 'friends'], default: 'everyone' },
  // null means it was taken off
  song: songSchema,
  place: placeField,
  people: peopleField,
  completedAt: { type: Date },
  alarm: {
    enabled: { type: Boolean, default: false },
    minutesBefore: { type: Number, enum: [5, 10, 30, 60], default: 10 },
  },
}, { timestamps: true });

// One task per rule per day
taskSchema.index(
  { series: 1, date: 1 },
  { unique: true, partialFilterExpression: { series: { $exists: true } } }
);

module.exports = mongoose.model.taskSchema || mongoose.model('Task', taskSchema);