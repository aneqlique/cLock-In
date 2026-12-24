// An error whose message is safe to show to the user.
class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Copies only the allowed fields, so clients can't set anything else.
const pick = (source, fields) => {
  const out = {};
  for (const field of fields) {
    if (source && Object.hasOwn(source, field) && source[field] !== undefined) out[field] = source[field];
  }
  return out;
};

module.exports = { HttpError, pick };
