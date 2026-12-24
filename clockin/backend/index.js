require('dotenv').config();
const connectDB = require('./config/db');
const app = require('./app');

const missing = ['MONGO_URI', 'JWT_SECRET'].filter((name) => !process.env[name]);
if (missing.length) {
  console.error(`Missing in .env: ${missing.join(', ')}`);
  process.exit(1);
}

const PORT = process.env.PORT || 5000;

// Connect first, so requests never arrive before the database is ready.
connectDB().then(() => {
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
});
