const mongoose = require('mongoose');

const user = { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true };

// `from` blocked `to`. It hides both people from each other.
const blockSchema = new mongoose.Schema({ from: user, to: user }, { timestamps: true });

blockSchema.index({ from: 1, to: 1 }, { unique: true });
blockSchema.index({ to: 1 });

module.exports = mongoose.model('Block', blockSchema);
