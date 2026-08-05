const express = require('express');
const { authenticate, requirePermission } = require('../middleware/auth');
const ctrl = require('../controllers/reportController');

const router = express.Router();
router.use(authenticate);
router.use(requirePermission('reports.export'));

router.get('/sales/export', ctrl.exportSales);
router.get('/inventory/export', ctrl.exportInventory);
router.get('/purchases/export', ctrl.exportPurchases);

module.exports = router;
