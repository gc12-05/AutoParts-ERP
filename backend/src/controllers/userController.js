const bcrypt = require('bcrypt');
const prisma = require('../config/prisma');
const { logAction } = require('../services/auditService');

async function list(req, res, next) {
  try {
    const users = await prisma.user.findMany({
      include: { role: true },
      orderBy: { fullName: 'asc' },
    });
    res.json(users.map(({ passwordHash, ...u }) => u));
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  try {
    const { fullName, email, username, password, roleId } = req.body;
    const passwordHash = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: { fullName, email, username, passwordHash, roleId: Number(roleId) },
      include: { role: true },
    });

    await logAction({ userId: req.user.id, action: 'USER_CREATE', entity: 'User', entityId: user.id, ip: req.ip });
    const { passwordHash: _, ...safeUser } = user;
    res.status(201).json(safeUser);
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const id = Number(req.params.id);
    const { fullName, email, roleId, active } = req.body;
    const user = await prisma.user.update({
      where: { id },
      data: { fullName, email, roleId: roleId ? Number(roleId) : undefined, active },
      include: { role: true },
    });
    await logAction({ userId: req.user.id, action: 'USER_UPDATE', entity: 'User', entityId: id, ip: req.ip });
    const { passwordHash, ...safeUser } = user;
    res.json(safeUser);
  } catch (err) {
    next(err);
  }
}

async function resetPassword(req, res, next) {
  try {
    const id = Number(req.params.id);
    const { newPassword } = req.body;
    const passwordHash = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({ where: { id }, data: { passwordHash } });
    await logAction({ userId: req.user.id, action: 'USER_PASSWORD_RESET', entity: 'User', entityId: id, ip: req.ip });
    res.json({ message: 'Contraseña actualizada' });
  } catch (err) {
    next(err);
  }
}

module.exports = { list, create, update, resetPassword };
