'use strict';
const { validationResult } = require('express-validator');
const Project = require('../models/Project');
const User = require('../models/User');
const Task = require('../models/Task');

const list = async (req, res) => {
  try {
    let projects;
    if (req.user.role === 'admin') {
      projects = await Project.find()
        .populate('owner', 'id name email')
        .populate('tasks', 'id status')
        .sort({ createdAt: -1 });
    } else {
      projects = await Project.find({
        $or: [
          { owner: req.user.id },
          { 'members.user': req.user.id }
        ]
      })
        .populate('owner', 'id name email')
        .populate('tasks', 'id status')
        .sort({ createdAt: -1 });
    }
    return res.json({ projects });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to fetch projects' });
  }
};

const create = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(422).json({ errors: errors.array() });

  const { name, description, deadline, color, status } = req.body;
  try {
    const project = await Project.create({ 
      name, description, deadline, color, status, 
      owner: req.user.id,
      members: [{ user: req.user.id, role: 'admin' }]
    });
    return res.status(201).json({ project });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to create project' });
  }
};

const getOne = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('owner', 'id name email')
      .populate('members.user', 'id name email')
      .populate({
        path: 'tasks',
        populate: { path: 'assignee', select: 'id name email' }
      });
    if (!project) return res.status(404).json({ error: 'Project not found' });
    
    // Transform members array for frontend compatibility
    const projectObj = project.toJSON();
    if (projectObj.members) {
      projectObj.members = projectObj.members.map(m => {
        if (m.user) {
          return { id: m.user.id, name: m.user.name, email: m.user.email, ProjectMember: { role: m.role } };
        }
        return m;
      });
    }
    
    return res.json({ project: projectObj });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to fetch project' });
  }
};

const update = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(422).json({ errors: errors.array() });

  try {
    const project = await Project.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!project) return res.status(404).json({ error: 'Project not found' });
    return res.json({ project });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to update project' });
  }
};

const remove = async (req, res) => {
  try {
    const project = await Project.findByIdAndDelete(req.params.id);
    if (!project) return res.status(404).json({ error: 'Project not found' });
    await Task.deleteMany({ project: req.params.id });
    return res.json({ message: 'Project deleted' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to delete project' });
  }
};

const addMember = async (req, res) => {
  const { userId, role } = req.body;
  try {
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ error: 'User not found' });
    
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ error: 'Project not found' });

    const existingMember = project.members.find(m => m.user.toString() === userId.toString());
    if (existingMember) {
      existingMember.role = role || 'member';
    } else {
      project.members.push({ user: userId, role: role || 'member' });
    }
    
    await project.save();
    return res.status(201).json({ message: 'Member added', user: { id: user.id, name: user.name, email: user.email } });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to add member' });
  }
};

const removeMember = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ error: 'Project not found' });
    
    project.members = project.members.filter(m => m.user.toString() !== req.params.userId.toString());
    await project.save();
    
    return res.json({ message: 'Member removed' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to remove member' });
  }
};

module.exports = { list, create, getOne, update, remove, addMember, removeMember };
