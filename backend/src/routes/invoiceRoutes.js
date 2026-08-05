const express = require('express');
const { authenticate, requirePermission } = require('../middleware/auth');
const ctrl = require('../controllers/invoiceController');

const router = express.Router();
router.use(authenticate);

router.get('/', ctrl.list);
router.post('/', requirePermission('invoices.create'), ctrl.createFromSale);

module.exports = router;
