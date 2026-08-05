const prisma = require('../config/prisma');

async function movements(req, res, next) {
  try {
    const { productId, type, page = 1, pageSize = 30 } = req.query;
    const where = {
      ...(productId && { productId: Number(productId) }),
      ...(type && { type }),
    };
    const [data, total] = await Promise.all([
      prisma.inventoryMove.findMany({
        where,
        include: { product: { select: { name: true, sku: true } }, user: { select: { fullName: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (Number(page) - 1) * Number(pageSize),
        take: Number(pageSize),
      }),
      prisma.inventoryMove.count({ where }),
    ]);
    res.json({ data, total, page: Number(page), pageSize: Number(pageSize) });
  } catch (err) {
    next(err);
  }
}

async function lowStockAlerts(req, res, next) {
  try {
    const products = await prisma.product.findMany({ where: { active: true } });
    const alerts = products
      .filter((p) => p.stock <= p.minStock)
      .map((p) => ({
        productId: p.id,
        name: p.name,
        sku: p.sku,
        stock: p.stock,
        minStock: p.minStock,
        severity: p.stock === 0 ? 'critical' : 'warning',
      }));
    res.json(alerts);
  } catch (err) {
    next(err);
  }
}

module.exports = { movements, lowStockAlerts };
