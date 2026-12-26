const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const userRoutes = require('./routes/userRoutes');
const taskRoutes = require('./routes/taskRoutes');
const seriesRoutes = require('./routes/seriesRoutes');
const uploadRoutes = require('./routes/uploadRoutes');
const postRoutes = require('./routes/postRoutes');
const peopleRoutes = require('./routes/peopleRoutes');
const momentRoutes = require('./routes/momentRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const messageRoutes = require('./routes/messageRoutes');
const reportRoutes = require('./routes/reportRoutes');
const { createGeneralLimiter } = require('./middleware/rateLimit');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();
app.disable('x-powered-by');
// On a host, how many proxies sit in front. Without it, everyone would share one limit.
app.set('trust proxy', Number(process.env.TRUST_PROXY) || false);

app.use(cors()); // any origin; requests are authorized by bearer token, not cookies
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Also tells a host that the app is alive
app.get('/api/health', (req, res) => {
  const ok = mongoose.connection.readyState === 1;
  res.status(ok ? 200 : 503).json({ ok });
});
app.use('/api', createGeneralLimiter());

app.use('/api/users', userRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/series', seriesRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/people', peopleRoutes);
app.use('/api/moments', momentRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/reports', reportRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
