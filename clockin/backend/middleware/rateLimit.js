const { rateLimit } = require('express-rate-limit');

// Slows down password guessing: only failed attempts count.
const createAuthLimiter = () =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    skipSuccessfulRequests: true,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { message: 'Too many attempts. Please try again in a few minutes.' },
  });

module.exports = { createAuthLimiter };
