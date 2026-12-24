const express = require('express');
const { getSeries, createSeries, updateSeries, deleteSeries } = require('../controllers/seriesController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();
router.use(authMiddleware);
router.route('/').get(getSeries).post(createSeries);
router.route('/:id').put(updateSeries).delete(deleteSeries);

module.exports = router;
