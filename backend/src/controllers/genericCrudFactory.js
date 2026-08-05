const prisma = require('../config/prisma');
const { logAction } = require('../services/auditService');

/**
 * Genera un controlador CRUD estándar para modelos simples de catálogo
 * (Supplier, Brand, Category). Mantiene Clean Code evitando repetir
 * la misma lógica de list/getById/create/update/remove en cada módulo.
 */
function createCrudController(modelName, { searchFields = ['name'], includeRelations = null, softDelete = true } = {}) {
  const model = prisma[modelName];
  const label = modelName.charAt(0).toUpperCase() + modelName.slice(1);

  return {
    async list(req, res, next) {
      try {
        const { search } = req.query;
        const where = {
          ...(softDelete ? { active: true } : {}),
          ...(search && {
            OR: searchFields.map((f) => ({ [f]: { contains: search, mode: 'insensitive' } })),
          }),
        };
        const data = await model.findMany({ where, orderBy: { name: 'asc' }, include: includeRelations });
        res.json(data);
      } catch (err) {
        next(err);
      }
    },

    async getById(req, res, next) {
      try {
        const item = await model.findUnique({ where: { id: Number(req.params.id) }, include: includeRelations });
        if (!item) return res.status(404).json({ message: `${label} no encontrado` });
        res.json(item);
      } catch (err) {
        next(err);
      }
    },

    async create(req, res, next) {
      try {
        const item = await model.create({ data: req.body });
        await logAction({ userId: req.user.id, action: `${label.toUpperCase()}_CREATE`, entity: label, entityId: item.id, ip: req.ip });
        res.status(201).json(item);
      } catch (err) {
        next(err);
      }
    },

    async update(req, res, next) {
      try {
        const id = Number(req.params.id);
        const item = await model.update({ where: { id }, data: req.body });
        await logAction({ userId: req.user.id, action: `${label.toUpperCase()}_UPDATE`, entity: label, entityId: id, ip: req.ip });
        res.json(item);
      } catch (err) {
        next(err);
      }
    },

    async remove(req, res, next) {
      try {
        const id = Number(req.params.id);
        if (softDelete) {
          await model.update({ where: { id }, data: { active: false } });
        } else {
          await model.delete({ where: { id } });
        }
        await logAction({ userId: req.user.id, action: `${label.toUpperCase()}_DELETE`, entity: label, entityId: id, ip: req.ip });
        res.json({ message: `${label} eliminado` });
      } catch (err) {
        next(err);
      }
    },
  };
}

module.exports = createCrudController;
