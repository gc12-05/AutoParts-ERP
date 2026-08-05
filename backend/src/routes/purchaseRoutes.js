const express = require('express');
const { authenticate, requirePermission } = require('../middleware/auth');
const ctrl = require('../controllers/purchaseController');

const router = express.Router();
router.use(authenticate);

router.get('/', ctrl.list);
router.get('/:id', ctrl.getById);
router.post('/', requirePermission('purchases.create'), ctrl.create);
router.patch('/:id/receive', requirePermission('purchases.receive'), ctrl.receive);

module.exports = router;
