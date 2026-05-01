'use strict';
const { validationResult } = require('express-validator');
const Task = require('../models/Task');
const User = require('../models/User');
const Project = require('../models/Project');

const list = async (req, res) => {
  try {
    const tasks = await Task.find({ project: req.params.id })
      .populate('assignee', 'id name email')
      .sort({ createdAt: -1 });
    return res.json({ tasks });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to fetch tasks' });
  }
};

const create = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(422).json({ errors: errors.array() });

  const { title, description, status, priority, assigneeId, dueDate } = req.body;
  try {
    const task = await Task.create({
      title, description, status, priority, 
      assignee: assigneeId || null, 
      dueDate,
      project: req.params.id,
    });
    const full = await Task.findById(task.id).populate('assignee', 'id name email');
    return res.status(201).json({ task: full });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to create task' });
  }
};

const update = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(422).json({ errors: errors.array() });

  try {
    const task = await Task.findById(req.params.taskId);
    if (!task) return res.status(404).json({ error: 'Task not found' });

    // Members can only update their own assigned tasks' status
    if (req.user.role !== 'admin') {
      const project = await Project.findById(task.project);
      const isOwner = project && project.owner.toString() === req.user.id.toString();
      const membership = project && project.members.find(m => m.user.toString() === req.user.id.toString());
      
      if (!isOwner && !membership) return res.status(403).json({ error: 'Not authorized' });
      if (!isOwner && membership.role === 'member' && task.assignee?.toString() !== req.user.id.toString()) {
        return res.status(403).json({ error: 'You can only update your own tasks' });
      }
    }
    
    // Map assigneeId from request to Mongoose schema assignee
    const updateData = { ...req.body };
    if (updateData.assigneeId !== undefined) {
      updateData.assignee = updateData.assigneeId;
      delete updateData.assigneeId;
    }
    
    await Task.findByIdAndUpdate(task.id, updateData);
    const full = await Task.findById(task.id).populate('assignee', 'id name email');
    return res.json({ task: full });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to update task' });
  }
};

const remove = async (req, res) => {
  try {
    const task = await Task.findByIdAndDelete(req.params.taskId);
    if (!task) return res.status(404).json({ error: 'Task not found' });
    return res.json({ message: 'Task deleted' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to delete task' });
  }
};

const patchStatus = async (req, res) => {
  const { status } = req.body;
  const valid = ['todo', 'in-progress', 'done'];
  if (!valid.includes(status)) return res.status(422).json({ error: 'Invalid status' });
  try {
    const task = await Task.findByIdAndUpdate(req.params.taskId, { status }, { new: true });
    if (!task) return res.status(404).json({ error: 'Task not found' });
    return res.json({ task });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to update status' });
  }
};

const myTasks = async (req, res) => {
  try {
    const tasks = await Task.find({ assignee: req.user.id })
      .populate('assignee', 'id name')
      .sort({ dueDate: 1 });
    return res.json({ tasks });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to fetch tasks' });
  }
};

module.exports = { list, create, update, remove, patchStatus, myTasks };
