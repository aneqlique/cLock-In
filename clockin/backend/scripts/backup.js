// Saves the whole database to backups/<day>.json.gz, readable only by you. Photos stay on Cloudinary.
//   npm run backup
require('dotenv').config({ quiet: true });
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const mongoose = require('mongoose');
const { EJSON } = mongoose.mongo.BSON;
const connectDB = require('../config/db');

const KEEP = 8;

const backup = async (folder = path.join(__dirname, '..', 'backups')) => {
  const { db } = mongoose.connection;
  const all = {};
  for (const { name } of await db.listCollections({}, { nameOnly: true }).toArray()) {
    if (!name.startsWith('system.')) all[name] = await db.collection(name).find().toArray();
  }
  fs.mkdirSync(folder, { recursive: true, mode: 0o700 });
  const file = path.join(folder, `${new Date().toISOString().slice(0, 10)}.json.gz`);
  fs.writeFileSync(file, zlib.gzipSync(EJSON.stringify(all, { relaxed: false })), { mode: 0o600 });
  // Keeps the newest ones
  const old = fs.readdirSync(folder).filter((f) => /^\d{4}-\d\d-\d\d\.json\.gz$/.test(f)).sort().slice(0, -KEEP);
  for (const f of old) fs.unlinkSync(path.join(folder, f));
  return { file, counts: Object.fromEntries(Object.entries(all).map(([name, docs]) => [name, docs.length])) };
};

module.exports = { backup };

if (require.main === module) {
  connectDB()
    .then(() => backup())
    .then(({ file, counts }) => console.log('Saved', file, counts))
    .finally(() => mongoose.disconnect());
}
