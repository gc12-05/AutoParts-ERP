const express = require('express');
const { authenticate } = require('../middleware/auth');
const ctrl = require('../controllers/inventoryController');

const router = express.Router();
router.use(authenticate);

router.get('/movements', ctrl.movements);
router.get('/alerts', ctrl.lowStockAlerts);

module.exports = router;
