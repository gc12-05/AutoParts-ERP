const express = require('express');
const { authenticate, requirePermission } = require('../middleware/auth');
const upload = require('../config/upload');
const ctrl = require('../controllers/productController');

const router = express.Router();

router.use(authenticate);

router.get('/', ctrl.list);
router.get('/scan/:code', ctrl.findByCode);
router.get('/:id', ctrl.getById);
router.post('/', requirePermission('products.create'), upload.single('photo'), ctrl.create);
router.put('/:id', requirePermission('products.update'), upload.single('photo'), ctrl.update);
router.patch('/:id/stock', requirePermission('inventory.adjust'), ctrl.adjustStock);
router.delete('/:id', requirePermission('products.delete'), ctrl.remove);

module.exports = router;
