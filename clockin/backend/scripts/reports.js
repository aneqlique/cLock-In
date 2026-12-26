// Shows what people reported or wrote, and errors from the app.
//   npm run reports                  open ones
//   npm run reports -- done <id>     looked at, nothing to do
//   npm run reports -- remove <id>   takes it down, or suspends a reported person
//   npm run reports -- unsuspend <username>
require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Feedback = require('../models/Feedback');
const Report = require('../models/Report');
const User = require('../models/User');
const { takeDown } = require('../services/reportService');

const day = (d) => d.toISOString().slice(0, 16).replace('T', ' ');

const list = async () => {
  const reports = await Report.find({ closed: false }).sort({ createdAt: 1 }).populate('from about', 'username').lean();
  const notes = await Feedback.find({ closed: false }).sort({ createdAt: 1 }).populate('from', 'username').lean();
  for (const r of reports) {
    console.log(`\n[${r._id}] ${day(r.createdAt)}  ${r.kind} by @${r.about?.username}, reported by @${r.from?.username}: ${r.reason}`);
    if (r.details) console.log(`  They said: ${r.details}`);
    if (r.text) console.log(`  ${r.text.replaceAll('\n', '\n  ')}`);
    r.images?.forEach((url) => console.log(`  ${url}`));
  }
  for (const n of notes) {
    console.log(`\n[${n._id}] ${day(n.createdAt)}  ${n.kind}${n.from ? ` from @${n.from.username}` : ''} (${n.app ?? 'unknown version'})\n  ${n.text}`);
    if (n.stack) console.log(`  ${n.stack.split('\n').slice(0, 6).join('\n  ')}`);
  }
  console.log(`\n${reports.length} reports, ${notes.length} notes`);
};

const run = async ([action, id]) => {
  if (!action) return list();
  if (action === 'unsuspend') {
    const { matchedCount } = await User.updateOne({ username: id }, { $set: { suspended: false } });
    return console.log(matchedCount ? `@${id} can log in again` : 'No such person');
  }
  const report = await Report.findById(id);
  const note = report ?? (await Feedback.findById(id));
  if (!note || !['done', 'remove'].includes(action)) return console.log('Nothing with that id, or an unknown action');
  if (action === 'remove') {
    if (!report) return console.log('Only reports can be removed. Use done.');
    await takeDown(report);
  }
  note.closed = true;
  await note.save();
  console.log(action === 'remove' ? 'Taken down' : 'Closed');
};

connectDB().then(() => run(process.argv.slice(2))).finally(() => mongoose.disconnect());
