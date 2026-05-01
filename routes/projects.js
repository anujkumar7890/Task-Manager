'use strict';
const router = require('express').Router();
const { body } = require('express-validator');
const ctrl = require('../controllers/projectController');
const { authenticate } = require('../middleware/auth');
const { resolveProjectRole, requireProjectAdmin } = require('../middleware/rbac');

// All project routes require auth
router.use(authenticate);

router.get('/', ctrl.list);

router.post('/', [
  body('name').trim().isLength({ min: 2, max: 150 }),
  body('status').optional({ nullable: true }).isIn(['active', 'completed', 'on-hold', 'cancelled']),
  body('deadline').optional({ nullable: true, checkFalsy: true }).isDate(),
  body('color').optional({ nullable: true }).matches(/^#[0-9a-fA-F]{6}$/),
], ctrl.create);

router.get('/:id', resolveProjectRole, ctrl.getOne);

router.put('/:id', resolveProjectRole, requireProjectAdmin, [
  body('name').optional().trim().isLength({ min: 2, max: 150 }),
  body('status').optional({ nullable: true }).isIn(['active', 'completed', 'on-hold', 'cancelled']),
  body('deadline').optional({ nullable: true, checkFalsy: true }).isDate(),
  body('color').optional({ nullable: true }).matches(/^#[0-9a-fA-F]{6}$/),
], ctrl.update);

router.delete('/:id', resolveProjectRole, requireProjectAdmin, ctrl.remove);

router.post('/:id/members', resolveProjectRole, requireProjectAdmin, ctrl.addMember);
router.delete('/:id/members/:userId', resolveProjectRole, requireProjectAdmin, ctrl.removeMember);

module.exports = router;
