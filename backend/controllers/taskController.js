const Task = require('../models/Task');
const Project = require('../models/Project');

// @desc Create a task under a project
// @route POST /api/tasks
// @access admin, manager
exports.createTask = async (req, res) => {
  try {
    const { title, description, priority, project, assignedTo } = req.body;

    if (!title || !project) {
      return res.status(400).json({ message: 'Title and project ID are required' });
    }

    const projectExists = await Project.findById(project);
    if (!projectExists) {
      return res.status(404).json({ message: 'Project not found' });
    }

    const task = await Task.create({
      title,
      description,
      priority,
      project,
      assignedTo,
      createdBy: req.user.id,
    });

    res.status(201).json({ task });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// @desc Get all tasks (optionally filtered by project or assignedTo)
// @route GET /api/tasks
// @access all roles (contributors/viewers see limited scope)
exports.getTasks = async (req, res) => {
  try {
    const { project, status } = req.query;
    let filter = {};

    if (project) filter.project = project;
    if (status) filter.status = status;

    // Contributors and viewers only see tasks assigned to them or created by them
    if (req.user.role === 'contributor' || req.user.role === 'viewer') {
      filter.$or = [{ assignedTo: req.user.id }, { createdBy: req.user.id }];
    }

    const tasks = await Task.find(filter)
      .populate('assignedTo', 'name email role')
      .populate('createdBy', 'name email role')
      .populate('project', 'name');

    res.status(200).json({ count: tasks.length, tasks });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// @desc Get single task by ID
// @route GET /api/tasks/:id
// @access all roles (with ownership check for contributor/viewer)
exports.getTaskById = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate('assignedTo', 'name email role')
      .populate('createdBy', 'name email role')
      .populate('project', 'name');

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const isOwner =
      (task.assignedTo && task.assignedTo._id.toString() === req.user.id) ||
      task.createdBy._id.toString() === req.user.id;

    if ((req.user.role === 'contributor' || req.user.role === 'viewer') && !isOwner) {
      return res.status(403).json({ message: 'Access denied: not your task' });
    }

    res.status(200).json({ task });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// @desc Update a task (status, details)
// @route PUT /api/tasks/:id
// @access admin, manager (full edit); contributor (status only, own tasks)
exports.updateTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const isAssignee = task.assignedTo && task.assignedTo.toString() === req.user.id;

    if (req.user.role === 'contributor') {
      // Contributors can only update status of their own assigned tasks
      if (!isAssignee) {
        return res.status(403).json({ message: 'Access denied: you can only update your own tasks' });
      }
      if (req.body.status !== undefined) task.status = req.body.status;
    } else if (req.user.role === 'admin' || req.user.role === 'manager') {
      // Full edit rights
      const { title, description, status, priority, assignedTo } = req.body;
      if (title !== undefined) task.title = title;
      if (description !== undefined) task.description = description;
      if (status !== undefined) task.status = status;
      if (priority !== undefined) task.priority = priority;
      if (assignedTo !== undefined) task.assignedTo = assignedTo;
    } else {
      return res.status(403).json({ message: 'Access denied: viewers cannot update tasks' });
    }

    await task.save();
    res.status(200).json({ task });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// @desc Delete a task
// @route DELETE /api/tasks/:id
// @access admin, manager
exports.deleteTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    await task.deleteOne();
    res.status(200).json({ message: 'Task deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};