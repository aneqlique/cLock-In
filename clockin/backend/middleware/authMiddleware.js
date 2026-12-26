const jwt = require('jsonwebtoken');
const User = require('../models/User');

const authMiddleware = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'No token provided' });
  }

  let decoded;
  try {
    decoded = jwt.verify(authHeader.split(' ')[1], process.env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    return res.status(403).json({ message: 'Invalid token' });
  }

  // Deleted and suspended accounts, and logins from before a password reset, stop working right away
  const user = await User.findById(decoded.id).select('passwordChangedAt suspended').lean();
  if (!user || user.suspended || (user.passwordChangedAt && decoded.iat * 1000 < user.passwordChangedAt.getTime())) {
    return res.status(401).json({ message: 'Please log in again.' });
  }
  req.user = decoded; // { id, user }
  next();
};

module.exports = authMiddleware;
