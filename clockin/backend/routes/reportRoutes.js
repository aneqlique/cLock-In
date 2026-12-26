const express = require('express');
const { createReport, sendFeedback, reportCrash } = require('../controllers/reportController');
const authMiddleware = require('../middleware/authMiddleware');
const { createReportLimiter } = require('../middleware/rateLimit');

const router = express.Router();

router.post('/crash', createReportLimiter(), reportCrash);
router.use(authMiddleware, createReportLimiter());
router.post('/', createReport);
router.post('/feedback', sendFeedback);

module.exports = router;
