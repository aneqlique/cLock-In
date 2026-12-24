const express = require('express');
const { getNotifications, markRead } = require('../controllers/notificationController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();
router.use(authMiddleware);

router.get('/', getNotifications);
router.post('/read', markRead);

module.exports = router;
