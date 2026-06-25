const express = require('express');
const analyticsController = require('../controllers/analyticsController');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

router.get('/me', analyticsController.getMyAnalytics);
router.get('/performance', analyticsController.getPerformanceHistory);
router.get('/executions', analyticsController.getExecutionHistory);

module.exports = router;
