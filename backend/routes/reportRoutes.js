const express = require('express');
const router = express.Router();
const {
  getTaskSummary,
  getWorkload,
  getOverview,
} = require('../controllers/reportController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.use(protect);
router.use(authorize('admin', 'manager')); // all report routes restricted to admin/manager

router.get('/task-summary', getTaskSummary);
router.get('/workload', getWorkload);
router.get('/overview', getOverview);

module.exports = router;