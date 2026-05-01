'use strict';
const Project = require('../models/Project');

const resolveProjectRole = async (req, res, next) => {
  try {
    const { id: projectId } = req.params;
    if (req.user.role === 'admin') {
      req.projectRole = 'admin';
      return next();
    }
    const project = await Project.findById(projectId);
    if (!project) return res.status(404).json({ error: 'Project not found' });
    
    if (project.owner.toString() === req.user.id.toString()) {
      req.projectRole = 'admin';
      return next();
    }

    const member = project.members.find(m => m.user.toString() === req.user.id.toString());
    if (!member) {
      return res.status(403).json({ error: 'You are not a member of this project' });
    }
    req.projectRole = member.role;
    next();
  } catch (err) {
    next(err);
  }
};

const requireProjectAdmin = (req, res, next) => {
  if (req.projectRole !== 'admin') {
    return res.status(403).json({ error: 'Project admin access required' });
  }
  next();
};

module.exports = { resolveProjectRole, requireProjectAdmin };
