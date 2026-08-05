const prisma = require('../config/prisma');
const { logAction } = require('../services/auditService');

async function listRoles(req, res, next) {
  try {
    const roles = await prisma.role.findMany({
      include: { permissions: { include: { permission: true } } },
      orderBy: { name: 'asc' },
    });
    res.json(roles);
  } catch (err) {
    next(err);
  }
}

async function listPermissions(req, res, next) {
  try {
    const permissions = await prisma.permission.findMany({ orderBy: { module: 'asc' } });
    res.json(permissions);
  } catch (err) {
    next(err);
  }
}

async function createRole(req, res, next) {
  try {
    const { name, description } = req.body;
    const role = await prisma.role.create({ data: { name, description } });
    await logAction({ userId: req.user.id, action: 'ROLE_CREATE', entity: 'Role', entityId: role.id, ip: req.ip });
    res.status(201).json(role);
  } catch (err) {
    next(err);
  }
}

/** Reemplaza el conjunto completo de permisos asignados a un rol */
async function setRolePermissions(req, res, next) {
  try {
    const roleId = Number(req.params.id);
    const { permissionIds } = req.body; // array de IDs de Permission

    await prisma.$transaction([
      prisma.rolePermission.deleteMany({ where: { roleId } }),
      prisma.rolePermission.createMany({
        data: permissionIds.map((permissionId) => ({ roleId, permissionId })),
      }),
    ]);

    await logAction({ userId: req.user.id, action: 'ROLE_PERMISSIONS_UPDATE', entity: 'Role', entityId: roleId, detail: { permissionIds }, ip: req.ip });

    const updated = await prisma.role.findUnique({ where: { id: roleId }, include: { permissions: { include: { permission: true } } } });
    res.json(updated);
  } catch (err) {
    next(err);
  }
}

module.exports = { listRoles, listPermissions, createRole, setRolePermissions };
