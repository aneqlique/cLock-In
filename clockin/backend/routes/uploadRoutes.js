const express = require('express');
const multer = require('multer');
const { uploadImages } = require('../controllers/uploadController');
const authMiddleware = require('../middleware/authMiddleware');
const { createUploadLimiter } = require('../middleware/rateLimit');
const { HttpError } = require('../utils/http');

const router = express.Router();

// Configure multer to use memory storage
const storage = multer.memoryStorage();
const upload = multer({ 
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB per file
  fileFilter: (req, file, cb) => {
    // Accept if mimetype starts with 'image/' or if mimetype is not set (mobile uploads)
    if (!file.mimetype || file.mimetype.startsWith('image/') || file.mimetype === 'application/octet-stream') {
      cb(null, true);
    } else {
      cb(new HttpError(400, 'Only image files are allowed'), false);
    }
  }
});

router.post('/', authMiddleware, createUploadLimiter(), upload.array('images', 10), uploadImages);

module.exports = router;
