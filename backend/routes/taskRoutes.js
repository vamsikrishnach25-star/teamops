const express = require('express');
const router = express.Router();
const {
  createTask,
  getTasks,
  getTaskById,
  updateTask,
  deleteTask,
} = require('../controllers/taskController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.use(protect);

router.post('/', authorize('admin', 'manager'), createTask);
router.get('/', getTasks); // all roles, filtered inside controller
router.get('/:id', getTaskById); // all roles, ownership checked inside controller
router.put('/:id', authorize('admin', 'manager', 'contributor'), updateTask); // viewers blocked at route level
router.delete('/:id', authorize('admin', 'manager'), deleteTask);

module.exports = router;