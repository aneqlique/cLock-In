const bcrypt = require('bcryptjs');
const { HttpError } = require('./http');

const MIN_PASSWORD_LENGTH = 6;

const hashPassword = async (password) => {
  if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
    throw new HttpError(400, `Password must be at least ${MIN_PASSWORD_LENGTH} characters`);
  }
  return bcrypt.hash(password, 10);
};

module.exports = { hashPassword };
