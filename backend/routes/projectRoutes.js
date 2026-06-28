const express = require('express');
const router = express.Router();
const {
  createProject,
  getProjects,
  getProjectById,
  updateProject,
  deleteProject,
} = require('../controllers/projectController');
const { protect, authorize } = require('../middleware/authMiddleware');

// All routes below require a valid login
router.use(protect);

router.post('/', authorize('admin', 'manager'), createProject);
router.get('/', getProjects); // all roles can view (filtered inside controller)
router.get('/:id', getProjectById); // all roles, ownership checked inside controller
router.put('/:id', authorize('admin', 'manager'), updateProject);
router.delete('/:id', authorize('admin'), deleteProject);

module.exports = router;