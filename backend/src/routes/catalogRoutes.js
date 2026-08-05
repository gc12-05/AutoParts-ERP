const express = require('express');
const { authenticate, requirePermission } = require('../middleware/auth');
const createCrudController = require('../controllers/genericCrudFactory');

function buildCatalogRouter(modelName, permissionPrefix, options) {
  const router = express.Router();
  const ctrl = createCrudController(modelName, options);
  router.use(authenticate);

  router.get('/', ctrl.list);
  router.get('/:id', ctrl.getById);
  router.post('/', requirePermission(`${permissionPrefix}.create`), ctrl.create);
  router.put('/:id', requirePermission(`${permissionPrefix}.update`), ctrl.update);
  router.delete('/:id', requirePermission(`${permissionPrefix}.delete`), ctrl.remove);

  return router;
}

const supplierRouter = buildCatalogRouter('supplier', 'suppliers', { searchFields: ['name', 'rfc', 'email'] });
const brandRouter = buildCatalogRouter('brand', 'brands', { softDelete: false });
const categoryRouter = buildCatalogRouter('category', 'categories', { softDelete: false });

module.exports = { supplierRouter, brandRouter, categoryRouter };
