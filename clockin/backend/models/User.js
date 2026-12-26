const mongoose = require('mongoose');
const { isTimeZone } = require('../utils/dates');

const userSchema = new mongoose.Schema({
  firstName: { type: String, required: true },
  lastName: { type: String, required: true },
  // age: { type: String, required: true },
  // gender: { type: String, required: true },
  // contactNumber: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  // type: { type: String, enum: ['admin', 'editor', 'viewer'], default: 'editor' }, // Default to 'editor'
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true, select: false },
  // Logins from before this stop working
  passwordChangedAt: { type: Date },
  suspended: { type: Boolean },
  // address: { type: String, required: true },
  // isActive: { type: Boolean, default: true },
  profilePicture: { type: String, default: '' },
  bio: { type: String, trim: true, maxlength: [160, 'Your bio can be up to 160 characters'], default: '' },
  // Private accounts don't show their posts to everyone
  isPrivate: { type: Boolean, default: false },
  // Friends see what kind of thing you're doing, never the task
  shareStatus: { type: Boolean, default: true },
  // Which version of the character they picked
  character: { type: String, enum: ['boy', 'girl'], default: 'boy' },
  // Where the phone is, to know which task is happening now
  timeZone: { type: String, validate: { validator: (v) => !v || isTimeZone(v), message: 'Invalid time zone' } },
  // False until a new account has been through its first setup. Older accounts don't have it.
  onboarded: { type: Boolean },
  notificationSettings: {
    enabled: { type: Boolean, default: true },
    taskReminders: { type: Boolean, default: true },
    socialInteractions: { type: Boolean, default: true },
    ringtone: { type: String, default: 'default' },
  },
  theme: { type: String, enum: ['light', 'dark', 'system'], default: 'system' },
  timeFormat: { type: String, enum: ['12h', '24h'], default: '12h' },
  // User-defined task categories; color is an index into the app's tint palette
  categories: {
    type: [{
      _id: false,
      key: { type: String, required: true, trim: true, maxlength: 40 },
      name: { type: String, required: true, trim: true, maxlength: 20 },
      color: { type: Number, min: 0, max: 7, default: 0 },
      icon: { type: String, default: 'spa' },
    }],
    default: () => [
      { key: 'school', name: 'School', color: 0, icon: 'school' },
      { key: 'work', name: 'Work', color: 1, icon: 'work' },
      { key: 'self', name: 'Self', color: 2, icon: 'spa' },
      { key: 'house', name: 'House', color: 0, icon: 'home' },
    ],
  },
}, {
  // Never send the password hash to clients
  toJSON: { transform: (_, ret) => { delete ret.password; delete ret.passwordChangedAt; delete ret.suspended; return ret; } },
});

module.exports = mongoose.model.userSchema || mongoose.model('User', userSchema);