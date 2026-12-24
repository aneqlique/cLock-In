const express = require('express');
const { createUser, loginUser, getMe, updateUser, deleteUser } = require('../controllers/userController');
const authMiddleware = require('../middleware/authMiddleware');
const { createAuthLimiter } = require('../middleware/rateLimit');

const router = express.Router();
const authLimiter = createAuthLimiter();

router.post('/', authLimiter, createUser);
router.post('/login', authLimiter, loginUser);
router.get('/me', authMiddleware, getMe);
router.route('/:id').put(authMiddleware, updateUser).delete(authMiddleware, deleteUser);

module.exports = router;
