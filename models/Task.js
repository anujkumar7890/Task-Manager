'use strict';
const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema({
  title: { type: String, required: true, minlength: 2, maxlength: 200 },
  description: { type: String },
  status: { type: String, enum: ['todo', 'in-progress', 'done'], default: 'todo' },
  priority: { type: String, enum: ['low', 'medium', 'high', 'critical'], default: 'medium' },
  project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  assignee: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  dueDate: { type: Date },
}, { timestamps: true });

taskSchema.set('toJSON', {
  transform: (doc, ret) => {
    ret.id = ret._id;
    if (ret.project && ret.project._id) { ret.projectId = ret.project._id; }
    else { ret.projectId = ret.project; }
    if (ret.assignee && ret.assignee._id) { ret.assigneeId = ret.assignee._id; }
    else { ret.assigneeId = ret.assignee; }
    delete ret._id;
    delete ret.__v;
    return ret;
  }
});

module.exports = mongoose.model('Task', taskSchema);
