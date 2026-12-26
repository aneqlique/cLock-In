const express = require('express');
const { signUpInfo, createUser, loginUser, getMe, updateUser, deleteUser } = require('../controllers/userController');
const { forgotPassword, resetPassword } = require('../controllers/passwordController');
const authMiddleware = require('../middleware/authMiddleware');
const { createAuthLimiter, createResetLimiter, createSignUpLimiter } = require('../middleware/rateLimit');

const router = express.Router();
const authLimiter = createAuthLimiter();

router.get('/sign-up', signUpInfo);
router.post('/', authLimiter, createSignUpLimiter(), createUser);
router.post('/forgot', createResetLimiter(), forgotPassword);
router.post('/reset', authLimiter, resetPassword);
router.post('/login', authLimiter, loginUser);
router.get('/me', authMiddleware, getMe);
router.route('/:id').put(authMiddleware, updateUser).delete(authLimiter, authMiddleware, deleteUser);

module.exports = router;
