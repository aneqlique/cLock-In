const Notification = require('../models/Notification');
const User = require('../models/User');
const { notificationsFor } = require('../services/notificationService');
const { HttpError } = require('../utils/http');

// Newest first
const getNotifications = async (req, res) => {
  const user = await User.findById(req.user.id).lean();
  if (!user) throw new HttpError(404, 'User not found');
  res.json(await notificationsFor(user));
};

const markRead = async (req, res) => {
  await Notification.updateMany({ to: req.user.id, read: false }, { $set: { read: true } });
  res.json({ message: 'Marked as read' });
};

module.exports = { getNotifications, markRead };
