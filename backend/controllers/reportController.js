const mongoose = require('mongoose');
const Task = require('../models/Task');
const Project = require('../models/Project');
const User = require('../models/User');

// @desc Get task counts grouped by status (for a project, or overall)
// @route GET /api/reports/task-summary
// @access admin, manager
exports.getTaskSummary = async (req, res) => {
  try {
    const { project } = req.query;

    if (project && !mongoose.Types.ObjectId.isValid(project)) {
      return res.status(400).json({ message: 'Invalid project ID' });
    }

    const matchStage = project ? { project: new mongoose.Types.ObjectId(project) } : {};

    const summary = await Task.aggregate([
      { $match: matchStage },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);

    // Normalize into a consistent shape
    const statuses = ['todo', 'in-progress', 'review', 'done'];
    const result = statuses.reduce((acc, status) => {
      const found = summary.find((s) => s._id === status);
      acc[status] = found ? found.count : 0;
      return acc;
    }, {});

    res.status(200).json({ summary: result });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// @desc Get workload per user (task counts by assignee)
// @route GET /api/reports/workload
// @access admin, manager
exports.getWorkload = async (req, res) => {
  try {
    const workload = await Task.aggregate([
      { $match: { assignedTo: { $ne: null } } },
      {
        $group: {
          _id: '$assignedTo',
          totalTasks: { $sum: 1 },
          done: {
            $sum: { $cond: [{ $eq: ['$status', 'done'] }, 1, 0] },
          },
          inProgress: {
            $sum: { $cond: [{ $eq: ['$status', 'in-progress'] }, 1, 0] },
          },
        },
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'user',
        },
      },
      { $unwind: '$user' },
      {
        $project: {
          _id: 0,
          userId: '$user._id',
          name: '$user.name',
          email: '$user.email',
          role: '$user.role',
          totalTasks: 1,
          done: 1,
          inProgress: 1,
        },
      },
    ]);

    res.status(200).json({ workload });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// @desc Get overall dashboard stats (projects, tasks, users counts)
// @route GET /api/reports/overview
// @access admin, manager
exports.getOverview = async (req, res) => {
  try {
    const [totalProjects, totalTasks, totalUsers, doneTasks] = await Promise.all([
      Project.countDocuments(),
      Task.countDocuments(),
      User.countDocuments(),
      Task.countDocuments({ status: 'done' }),
    ]);

    const completionRate = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

    res.status(200).json({
      totalProjects,
      totalTasks,
      totalUsers,
      doneTasks,
      completionRate, // percentage
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};