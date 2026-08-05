const express = require('express');
const { authenticate, requirePermission } = require('../middleware/auth');
const ctrl = require('../controllers/clientController');

const router = express.Router();
router.use(authenticate);

router.get('/', ctrl.list);
router.get('/:id', ctrl.getById);
router.post('/', requirePermission('clients.create'), ctrl.create);
router.put('/:id', requirePermission('clients.update'), ctrl.update);
router.delete('/:id', requirePermission('clients.delete'), ctrl.remove);

module.exports = router;
