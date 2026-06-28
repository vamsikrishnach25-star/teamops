const Project = require('../models/Project');

// @desc Create a new project
// @route POST /api/projects
// @access admin, manager
exports.createProject = async (req, res) => {
  try {
    const { name, description, members } = req.body;

    if (!name) {
      return res.status(400).json({ message: 'Project name is required' });
    }

    const project = await Project.create({
      name,
      description,
      members: members || [],
      createdBy: req.user.id,
    });

    res.status(201).json({ project });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// @desc Get all projects (filtered by membership unless admin)
// @route GET /api/projects
// @access all authenticated roles
exports.getProjects = async (req, res) => {
  try {
    let projects;

    if (req.user.role === 'admin') {
      // Admin sees everything
      projects = await Project.find().populate('members', 'name email role');
    } else {
      // Others see only projects they're a member of, or created
      projects = await Project.find({
        $or: [{ members: req.user.id }, { createdBy: req.user.id }],
      }).populate('members', 'name email role');
    }

    res.status(200).json({ count: projects.length, projects });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// @desc Get a single project by ID
// @route GET /api/projects/:id
// @access all authenticated roles (if member/admin)
exports.getProjectById = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id).populate('members', 'name email role');

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    const isMember = project.members.some((m) => m._id.toString() === req.user.id);
    const isCreator = project.createdBy.toString() === req.user.id;

    if (req.user.role !== 'admin' && !isMember && !isCreator) {
      return res.status(403).json({ message: 'Access denied: not a project member' });
    }

    res.status(200).json({ project });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// @desc Update a project
// @route PUT /api/projects/:id
// @access admin, manager (creator)
exports.updateProject = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    const isCreator = project.createdBy.toString() === req.user.id;

    if (req.user.role !== 'admin' && !isCreator) {
      return res.status(403).json({ message: 'Access denied: only admin or project creator can update' });
    }

    const { name, description, status, members } = req.body;

    if (name !== undefined) project.name = name;
    if (description !== undefined) project.description = description;
    if (status !== undefined) project.status = status;
    if (members !== undefined) project.members = members;

    await project.save();

    res.status(200).json({ project });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// @desc Delete a project
// @route DELETE /api/projects/:id
// @access admin only
exports.deleteProject = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    await project.deleteOne();

    res.status(200).json({ message: 'Project deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};