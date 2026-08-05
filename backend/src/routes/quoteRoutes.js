const express = require('express');
const { authenticate, requirePermission } = require('../middleware/auth');
const ctrl = require('../controllers/quoteController');

const router = express.Router();
router.use(authenticate);

router.get('/', ctrl.list);
router.get('/:id', ctrl.getById);
router.post('/', requirePermission('quotes.create'), ctrl.create);
router.post('/:id/pdf', requirePermission('quotes.create'), ctrl.generatePdf);

module.exports = router;
