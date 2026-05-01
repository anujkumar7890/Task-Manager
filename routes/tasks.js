'use strict';
const router = require('express').Router({ mergeParams: true });
const { body } = require('express-validator');
const ctrl = require('../controllers/taskController');
const { authenticate } = require('../middleware/auth');
const { resolveProjectRole, requireProjectAdmin } = require('../middleware/rbac');

router.use(authenticate);

// /api/tasks/my — dashboard endpoint (no project param)
router.get('/my', ctrl.myTasks);

// Project-scoped task routes
router.get('/project/:id', resolveProjectRole, ctrl.list);

router.post('/project/:id', resolveProjectRole, requireProjectAdmin, [
  body('title').trim().isLength({ min: 2, max: 200 }),
  body('status').optional({ nullable: true }).isIn(['todo', 'in-progress', 'done']),
  body('priority').optional({ nullable: true }).isIn(['low', 'medium', 'high', 'critical']),
  body('assigneeId').optional({ nullable: true, checkFalsy: true }).isMongoId(),
  body('dueDate').optional({ nullable: true, checkFalsy: true }).isDate(),
], ctrl.create);

router.put('/project/:id/:taskId', resolveProjectRole, [
  body('title').optional().trim().isLength({ min: 2, max: 200 }),
  body('status').optional({ nullable: true }).isIn(['todo', 'in-progress', 'done']),
  body('priority').optional({ nullable: true }).isIn(['low', 'medium', 'high', 'critical']),
  body('assigneeId').optional({ nullable: true, checkFalsy: true }).isMongoId(),
  body('dueDate').optional({ nullable: true, checkFalsy: true }).isDate(),
], ctrl.update);

router.delete('/project/:id/:taskId', resolveProjectRole, requireProjectAdmin, ctrl.remove);

router.patch('/project/:id/:taskId/status', resolveProjectRole, ctrl.patchStatus);

module.exports = router;
