const express = require('express');
const {
  getPosts,
  getPost,
  removeMyTag,
  createOrUpdatePost,
  createGroupPost,
  updatePost,
  deletePost,
  toggleLike,
  addComment,
  getComments
} = require('../controllers/postController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

// Get all posts
router.get('/', authMiddleware, getPosts);

// Create or update post
router.post('/', authMiddleware, createOrUpdatePost);

// Post several tasks together
router.post('/group', authMiddleware, createGroupPost);

// One post, or change or take down one of yours
router.route('/:postId').get(authMiddleware, getPost).put(authMiddleware, updatePost).delete(authMiddleware, deletePost);

// Take your own tag off a post
router.delete('/:postId/tag', authMiddleware, removeMyTag);

// Toggle like on a post
router.post('/:postId/like', authMiddleware, toggleLike);

// Add comment to a post
router.post('/:postId/comment', authMiddleware, addComment);

// Get comments for a post
router.get('/:postId/comments', authMiddleware, getComments);

module.exports = router;
