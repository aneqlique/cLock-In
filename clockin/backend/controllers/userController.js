const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Task = require('../models/Task');
const Message = require('../models/Message');
const Moment = require('../models/Moment');
const Notification = require('../models/Notification');
const Post = require('../models/Post');
const Follow = require('../models/Follow');
const Block = require('../models/Block');
const Series = require('../models/Series');
const { HttpError, pick } = require('../utils/http');

const REGISTER_FIELDS = ['firstName', 'lastName', 'email', 'username'];
const EDITABLE_FIELDS = [
  ...REGISTER_FIELDS,
  'profilePicture',
  'bio',
  'isPrivate',
  'notificationSettings',
  'theme',
  'timeFormat',
  'categories',
  'onboarded',
  'shareStatus',
  'character',
  'timeZone',
];
const MIN_PASSWORD_LENGTH = 6;

const requireSelf = (req) => {
  if (req.params.id !== req.user.id) throw new HttpError(403, 'Not authorized');
};

const createUser = async (req, res) => {
  const { password } = req.body || {};
  if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
    throw new HttpError(400, `Password must be at least ${MIN_PASSWORD_LENGTH} characters`);
  }
  const user = await User.create({
    ...pick(req.body, REGISTER_FIELDS),
    onboarded: false,
    password: await bcrypt.hash(password, 10),
  });
  res.status(201).json(user);
};

const loginUser = async (req, res) => {
  const { username, password } = req.body || {};
  // Strings only: an object here would be read as a MongoDB query operator.
  if (typeof username !== 'string' || typeof password !== 'string') {
    throw new HttpError(400, 'Username and password are required');
  }

  const user = await User.findOne({ username }).select('+password');
  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw new HttpError(401, 'Wrong username or password.');
  }

  const token = jwt.sign({ id: user._id, user: user.username }, process.env.JWT_SECRET, { expiresIn: '7d' });
  res.json({
    message: 'Login successful',
    token,
    firstname: user.firstName,
    lastname: user.lastName,
  });
};

const getMe = async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) throw new HttpError(404, 'User not found');
  res.json(user);
};

// Posts and comments carry a copy of the author's name and photo.
const refreshAuthorCopies = async (user) => {
  const { username, profilePicture } = user;
  await Post.updateMany({ userId: user._id }, { $set: { username, profilePicture } });
  await Post.updateMany(
    { 'comments.userId': user._id },
    { $set: { 'comments.$[mine].username': username, 'comments.$[mine].profilePicture': profilePicture } },
    { arrayFilters: [{ 'mine.userId': user._id }] }
  );
};

const updateUser = async (req, res) => {
  requireSelf(req);
  const updates = pick(req.body, EDITABLE_FIELDS);
  const user = await User.findByIdAndUpdate(
    req.user.id,
    { $set: updates },
    { new: true, runValidators: true }
  );
  if (!user) throw new HttpError(404, 'User not found');
  if ('username' in updates || 'profilePicture' in updates) await refreshAuthorCopies(user);
  // A public account doesn't need to approve anyone, so waiting requests go through.
  if (updates.isPrivate === false) {
    await Follow.updateMany({ to: user._id, status: 'pending' }, { $set: { status: 'accepted' } });
  }
  res.json(user);
};

// Deletes the account and everything it left behind.
const deleteUser = async (req, res) => {
  requireSelf(req);
  const userId = req.user.id;
  await Series.deleteMany({ user: userId });
  await Task.deleteMany({ user: userId });
  await Post.deleteMany({ userId });
  await Moment.deleteMany({ userId });
  await Message.deleteMany({ $or: [{ from: userId }, { to: userId }] });
  await Promise.all([Post, Task].map((model) => model.updateMany({ people: userId }, { $pull: { people: userId } })));
  await Follow.deleteMany({ $or: [{ from: userId }, { to: userId }] });
  await Notification.deleteMany({ $or: [{ from: userId }, { to: userId }] });
  await Block.deleteMany({ $or: [{ from: userId }, { to: userId }] });
  await Post.updateMany({ 'comments.userId': userId }, { $pull: { comments: { userId } } });
  await Post.updateMany({ likedBy: userId }, { $pull: { likedBy: userId }, $inc: { likes: -1 } });
  await User.findByIdAndDelete(userId);
  res.json({ message: 'User deleted successfully' });
};

module.exports = { createUser, loginUser, getMe, updateUser, deleteUser };
