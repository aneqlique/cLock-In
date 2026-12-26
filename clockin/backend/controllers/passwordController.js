const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const PasswordReset = require('../models/PasswordReset');
const User = require('../models/User');
const mail = require('../utils/mail');
const { HttpError } = require('../utils/http');
const { hashPassword } = require('../utils/passwords');

const MINUTE = 60 * 1000;
const VALID_FOR = 15 * MINUTE;
const MAX_TRIES = 5;
const WRONG_CODE = "That code isn't right, or it's too old. Ask for a new one.";

const findByEmail = async (email) => {
  if (typeof email !== 'string' || !email.trim()) throw new HttpError(400, 'Enter your email');
  return (await User.findOne({ email: email.trim() })) ?? User.findOne({ email: email.trim() }).collation({ locale: 'en', strength: 2 });
};

const sendCode = async (user) => {
  const last = await PasswordReset.findOne({ user: user._id });
  if (last && Date.now() - last.sentAt.getTime() < MINUTE) return; // the one they have is still new
  const code = String(crypto.randomInt(1e8)).padStart(8, '0');
  await PasswordReset.findOneAndUpdate(
    { user: user._id },
    { $set: { codeHash: await bcrypt.hash(code, 10), sentAt: new Date(), tries: 0 } },
    { upsert: true }
  );
  await mail.send({
    to: user.email,
    subject: 'Your cLock-In code',
    text: `Hi ${user.firstName},\n\nYour code to choose a new password is ${code}. It works for 15 minutes.\n\nYour username is ${user.username}. If you didn't ask for this, you can ignore this email.`,
  });
};

// Always gives the same answer, so nobody can find out who has an account
const forgotPassword = async (req, res) => {
  if (!mail.ready()) throw new HttpError(400, "Password reset isn't set up yet.");
  const user = await findByEmail(req.body?.email);
  if (user) sendCode(user).catch((e) => console.error("Couldn't send a reset code:", e.message));
  res.json({ message: 'If that email has an account, a code is on its way.' });
};

const resetPassword = async (req, res) => {
  const { email, code, password } = req.body || {};
  if (typeof code !== 'string') throw new HttpError(400, 'Enter the code from the email');
  const newHash = await hashPassword(password);
  const user = await findByEmail(email);
  // Counts the try first, so many at once can't slip through
  const reset =
    user &&
    (await PasswordReset.findOneAndUpdate(
      { user: user._id, tries: { $lt: MAX_TRIES }, sentAt: { $gt: new Date(Date.now() - VALID_FOR) } },
      { $inc: { tries: 1 } }
    ));
  if (!reset || !(await bcrypt.compare(code.trim(), reset.codeHash))) throw new HttpError(400, WRONG_CODE);
  const { deletedCount } = await PasswordReset.deleteOne({ _id: reset._id, codeHash: reset.codeHash });
  if (!deletedCount) throw new HttpError(400, WRONG_CODE);
  // Logins carry whole seconds
  const passwordChangedAt = new Date(Math.floor(Date.now() / 1000) * 1000);
  await User.updateOne({ _id: user._id }, { $set: { password: newHash, passwordChangedAt } });
  res.json({ message: 'Password changed', username: user.username });
};

module.exports = { forgotPassword, resetPassword };
