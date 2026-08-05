const express = require('express');
const { authenticate, requireRole } = require('../middleware/auth');
const ctrl = require('../controllers/roleController');

const router = express.Router();
router.use(authenticate);

router.get('/', ctrl.listRoles);
router.get('/permissions/all', ctrl.listPermissions);
router.post('/', requireRole('Administrador'), ctrl.createRole);
router.put('/:id/permissions', requireRole('Administrador'), ctrl.setRolePermissions);

module.exports = router;
