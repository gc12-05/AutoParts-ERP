const prisma = require('../config/prisma');

function startOfDay(d = new Date()) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}
function startOfMonth(d = new Date()) {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

async function summary(req, res, next) {
  try {
    const today = startOfDay();
    const monthStart = startOfMonth();

    const [salesToday, salesMonth, purchasesMonth, lowStockProducts, topProducts, frequentClients] = await Promise.all([
      prisma.sale.aggregate({
        where: { createdAt: { gte: today }, status: 'COMPLETED' },
        _sum: { total: true, profit: true },
        _count: true,
      }),
      prisma.sale.aggregate({
        where: { createdAt: { gte: monthStart }, status: 'COMPLETED' },
        _sum: { total: true, profit: true },
        _count: true,
      }),
      prisma.purchase.aggregate({
        where: { createdAt: { gte: monthStart } },
        _sum: { total: true },
      }),
      prisma.product.findMany({
        where: { active: true },
        select: { id: true, name: true, stock: true, minStock: true, photoUrl: true },
      }),
      prisma.saleItem.groupBy({
        by: ['productId'],
        _sum: { quantity: true },
        orderBy: { _sum: { quantity: 'desc' } },
        take: 5,
      }),
      prisma.sale.groupBy({
        by: ['clientId'],
        where: { clientId: { not: null } },
        _count: { id: true },
        orderBy: { _count: { id: 'desc' } },
        take: 5,
      }),
    ]);

    const lowStock = lowStockProducts.filter((p) => p.stock <= p.minStock);
    const outOfStock = lowStockProducts.filter((p) => p.stock === 0);

    const topProductIds = topProducts.map((t) => t.productId);
    const topProductDetails = await prisma.product.findMany({ where: { id: { in: topProductIds } } });
    const topProductsFull = topProducts.map((t) => ({
      product: topProductDetails.find((p) => p.id === t.productId),
      unitsSold: t._sum.quantity,
    }));

    const clientIds = frequentClients.map((c) => c.clientId);
    const clientDetails = await prisma.client.findMany({ where: { id: { in: clientIds } } });
    const frequentClientsFull = frequentClients.map((c) => ({
      client: clientDetails.find((cl) => cl.id === c.clientId),
      purchases: c._count.id,
    }));

    res.json({
      salesToday: { total: salesToday._sum.total || 0, count: salesToday._count, profit: salesToday._sum.profit || 0 },
      salesMonth: { total: salesMonth._sum.total || 0, count: salesMonth._count, profit: salesMonth._sum.profit || 0 },
      purchasesMonth: { total: purchasesMonth._sum.total || 0 },
      lowStockCount: lowStock.length,
      outOfStockCount: outOfStock.length,
      lowStockProducts: lowStock.slice(0, 10),
      topProducts: topProductsFull,
      frequentClients: frequentClientsFull,
    });
  } catch (err) {
    next(err);
  }
}

/** Serie diaria de ventas/compras/ganancias para los últimos N días (Chart.js) */
async function charts(req, res, next) {
  try {
    const days = Number(req.query.days) || 30;
    const since = new Date();
    since.setDate(since.getDate() - days);

    const sales = await prisma.sale.findMany({
      where: { createdAt: { gte: since }, status: 'COMPLETED' },
      select: { createdAt: true, total: true, profit: true },
    });
    const purchases = await prisma.purchase.findMany({
      where: { createdAt: { gte: since } },
      select: { createdAt: true, total: true },
    });
    const moves = await prisma.inventoryMove.findMany({
      where: { createdAt: { gte: since } },
      select: { createdAt: true, type: true, quantity: true },
    });

    const bucket = {};
    for (let i = 0; i <= days; i++) {
      const d = new Date(since);
      d.setDate(d.getDate() + i);
      const key = d.toISOString().slice(0, 10);
      bucket[key] = { date: key, sales: 0, purchases: 0, profit: 0, stockIn: 0, stockOut: 0 };
    }

    sales.forEach((s) => {
      const key = s.createdAt.toISOString().slice(0, 10);
      if (bucket[key]) {
        bucket[key].sales += Number(s.total);
        bucket[key].profit += Number(s.profit);
      }
    });
    purchases.forEach((p) => {
      const key = p.createdAt.toISOString().slice(0, 10);
      if (bucket[key]) bucket[key].purchases += Number(p.total);
    });
    moves.forEach((m) => {
      const key = m.createdAt.toISOString().slice(0, 10);
      if (!bucket[key]) return;
      if (m.type === 'IN') bucket[key].stockIn += m.quantity;
      if (m.type === 'OUT') bucket[key].stockOut += m.quantity;
    });

    res.json({ series: Object.values(bucket) });
  } catch (err) {
    next(err);
  }
}

module.exports = { summary, charts };
