'use strict';
const router = require('express').Router();
const { authenticate, requireSystemAdmin } = require('../middleware/auth');
const ctrl = require('../controllers/userController');

router.use(authenticate);

router.get('/', requireSystemAdmin, ctrl.list);
router.get('/:id', ctrl.getOne);

module.exports = router;
