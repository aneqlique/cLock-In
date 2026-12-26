const express = require('express');
const { getChats, getMessages, sendMessage, markRead, deleteMessage } = require('../controllers/messageController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();
router.use(authMiddleware);

router.get('/', getChats);
router.route('/:id').get(getMessages).post(sendMessage);
router.post('/:id/read', markRead);
router.delete('/:id/:messageId', deleteMessage);

module.exports = router;
