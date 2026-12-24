const multer = require('multer');

const notFound = (req, res) => res.status(404).json({ message: 'Not found' });

// Express 5 forwards rejected async handlers here, so controllers just throw.
const errorHandler = (error, req, res, next) => {
  if (res.headersSent) return next(error);

  let status = 500;
  let message = 'Something went wrong. Please try again.';

  if (error.code === 11000) {
    const field = Object.keys(error.keyPattern || {})[0];
    status = 409;
    message =
      field === 'email' ? 'That email is already registered.'
      : field === 'username' ? 'That username is taken.'
      : 'That already exists.';
  } else if (error.name === 'ValidationError') {
    status = 400;
    message = Object.values(error.errors || {})[0]?.message || 'Invalid data';
  } else if (error.name === 'CastError') {
    status = 400;
    message = `Invalid ${error.path}`;
  } else if (error instanceof multer.MulterError) {
    status = 400;
    message =
      error.code === 'LIMIT_FILE_SIZE' ? 'Each photo must be 5 MB or smaller.'
      : error.code === 'LIMIT_UNEXPECTED_FILE' ? 'You can upload up to 10 photos.'
      : error.message;
  } else if (error.status >= 400 && error.status < 500) {
    status = error.status;
    message = error.message;
  }

  if (status >= 500) console.error(error);
  res.status(status).json({ message });
};

module.exports = { notFound, errorHandler };
