const express = require('express');
const { getMoments, createMoment, deleteMoment } = require('../controllers/momentController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();
router.use(authMiddleware);

router.route('/').get(getMoments).post(createMoment);
router.delete('/:id', deleteMoment);

module.exports = router;
