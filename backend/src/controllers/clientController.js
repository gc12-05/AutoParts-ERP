const prisma = require('../config/prisma');
const { logAction } = require('../services/auditService');

async function list(req, res, next) {
  try {
    const { search } = req.query;
    const clients = await prisma.client.findMany({
      where: {
        active: true,
        ...(search && {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { email: { contains: search, mode: 'insensitive' } },
            { rfc: { contains: search, mode: 'insensitive' } },
          ],
        }),
      },
      orderBy: { name: 'asc' },
    });
    res.json(clients);
  } catch (err) {
    next(err);
  }
}

async function getById(req, res, next) {
  try {
    const client = await prisma.client.findUnique({
      where: { id: Number(req.params.id) },
      include: { sales: { orderBy: { createdAt: 'desc' }, take: 10 } },
    });
    if (!client) return res.status(404).json({ message: 'Cliente no encontrado' });
    res.json(client);
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  try {
    const client = await prisma.client.create({ data: req.body });
    await logAction({ userId: req.user.id, action: 'CLIENT_CREATE', entity: 'Client', entityId: client.id, ip: req.ip });
    res.status(201).json(client);
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const id = Number(req.params.id);
    const client = await prisma.client.update({ where: { id }, data: req.body });
    await logAction({ userId: req.user.id, action: 'CLIENT_UPDATE', entity: 'Client', entityId: id, ip: req.ip });
    res.json(client);
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    const id = Number(req.params.id);
    await prisma.client.update({ where: { id }, data: { active: false } });
    await logAction({ userId: req.user.id, action: 'CLIENT_DEACTIVATE', entity: 'Client', entityId: id, ip: req.ip });
    res.json({ message: 'Cliente desactivado' });
  } catch (err) {
    next(err);
  }
}

module.exports = { list, getById, create, update, remove };
