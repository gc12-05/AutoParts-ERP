const express = require('express');
const { authenticate, requirePermission } = require('../middleware/auth');
const ctrl = require('../controllers/saleController');

const router = express.Router();
router.use(authenticate);

router.get('/', ctrl.list);
router.get('/:id', ctrl.getById);
router.post('/', requirePermission('sales.create'), ctrl.create);
router.patch('/:id/cancel', requirePermission('sales.cancel'), ctrl.cancel);

module.exports = router;
