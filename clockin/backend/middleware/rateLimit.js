const { rateLimit, ipKeyGenerator } = require('express-rate-limit');

const MINUTE = 60 * 1000;
const limiter = (options) =>
  rateLimit({
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { message: 'Too many attempts. Please try again in a few minutes.' },
    ...options,
  });
// Read at every request, so tests and the host can change it
const fromEnv = (name, normal) => () => Number(process.env[name]) || normal;
// Several people can share one address, so signed-in people are counted one by one
const byPerson = (req) => (req.user ? String(req.user.id) : ipKeyGenerator(req.ip));

// Slows down password guessing: only failed attempts count.
const createAuthLimiter = () => limiter({ windowMs: 15 * MINUTE, limit: fromEnv('AUTH_LIMIT', 20), skipSuccessfulRequests: true });
const createSignUpLimiter = () => limiter({ windowMs: 60 * MINUTE, limit: fromEnv('SIGNUP_LIMIT', 10), skipFailedRequests: true, message: { message: 'Too many new accounts from here. Please try again later.' } });
const createResetLimiter = () => limiter({ windowMs: 60 * MINUTE, limit: fromEnv('RESET_LIMIT', 10) });
const createUploadLimiter = () => limiter({ windowMs: 60 * MINUTE, limit: 100, keyGenerator: byPerson, message: { message: "That's a lot of photos. Please try again in a while." } });
const createReportLimiter = () => limiter({ windowMs: 60 * MINUTE, limit: fromEnv('REPORT_LIMIT', 30), keyGenerator: byPerson });
// Far more than the app ever needs, so only runaway or hostile clients notice
const createGeneralLimiter = () => limiter({ windowMs: 5 * MINUTE, limit: fromEnv('REQUEST_LIMIT', 1500) });

module.exports = { createAuthLimiter, createSignUpLimiter, createResetLimiter, createUploadLimiter, createReportLimiter, createGeneralLimiter };
