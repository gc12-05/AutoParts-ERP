const prisma = require('../config/prisma');
const { logAction } = require('../services/auditService');

async function generateFolio() {
  const count = await prisma.sale.count();
  return `V-${String(count + 1).padStart(6, '0')}`;
}

async function list(req, res, next) {
  try {
    const { from, to, clientId, page = 1, pageSize = 20 } = req.query;
    const where = {
      ...(clientId && { clientId: Number(clientId) }),
      ...(from || to
        ? {
            createdAt: {
              ...(from && { gte: new Date(from) }),
              ...(to && { lte: new Date(to) }),
            },
          }
        : {}),
    };

    const [data, total] = await Promise.all([
      prisma.sale.findMany({
        where,
        include: { client: true, createdBy: { select: { fullName: true } }, items: true },
        orderBy: { createdAt: 'desc' },
        skip: (Number(page) - 1) * Number(pageSize),
        take: Number(pageSize),
      }),
      prisma.sale.count({ where }),
    ]);

    res.json({ data, total, page: Number(page), pageSize: Number(pageSize) });
  } catch (err) {
    next(err);
  }
}

async function getById(req, res, next) {
  try {
    const sale = await prisma.sale.findUnique({
      where: { id: Number(req.params.id) },
      include: { client: true, createdBy: true, items: { include: { product: true } }, invoice: true },
    });
    if (!sale) return res.status(404).json({ message: 'Venta no encontrada' });
    res.json(sale);
  } catch (err) {
    next(err);
  }
}

/**
 * Crea una venta de forma atómica:
 * 1. Verifica stock suficiente de cada producto
 * 2. Descuenta stock
 * 3. Registra movimientos de inventario
 * 4. Calcula subtotal, impuesto, total y ganancia
 */
async function create(req, res, next) {
  try {
    const { clientId, items, taxRate = 0.16 } = req.body;

    if (!items || !items.length) {
      return res.status(400).json({ message: 'La venta debe incluir al menos un producto' });
    }

    const result = await prisma.$transaction(async (tx) => {
      let subtotal = 0;
      let totalCost = 0;
      const saleItemsData = [];

      for (const item of items) {
        const product = await tx.product.findUnique({ where: { id: item.productId } });
        if (!product) throw Object.assign(new Error(`Producto ${item.productId} no existe`), { status: 400 });
        if (product.stock < item.quantity) {
          throw Object.assign(new Error(`Stock insuficiente para "${product.name}" (disponible: ${product.stock})`), { status: 400 });
        }

        const unitPrice = item.unitPrice ?? Number(product.price);
        const lineSubtotal = unitPrice * item.quantity;
        subtotal += lineSubtotal;
        totalCost += Number(product.cost) * item.quantity;

        saleItemsData.push({
          productId: product.id,
          quantity: item.quantity,
          unitPrice,
          unitCost: product.cost,
          subtotal: lineSubtotal,
        });

        await tx.product.update({ where: { id: product.id }, data: { stock: { decrement: item.quantity } } });
      }

      const tax = subtotal * taxRate;
      const total = subtotal + tax;
      const profit = subtotal - totalCost;
      const folio = await generateFolio();

      const sale = await tx.sale.create({
        data: {
          folio,
          clientId: clientId || null,
          subtotal,
          tax,
          total,
          profit,
          createdById: req.user.id,
          items: { create: saleItemsData },
        },
        include: { items: true },
      });

      for (const item of saleItemsData) {
        await tx.inventoryMove.create({
          data: {
            productId: item.productId,
            type: 'OUT',
            quantity: item.quantity,
            reason: `Venta ${folio}`,
            userId: req.user.id,
            refType: 'sale',
            refId: sale.id,
          },
        });
      }

      return sale;
    });

    await logAction({ userId: req.user.id, action: 'SALE_CREATE', entity: 'Sale', entityId: result.id, ip: req.ip });

    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

async function cancel(req, res, next) {
  try {
    const id = Number(req.params.id);

    const result = await prisma.$transaction(async (tx) => {
      const sale = await tx.sale.findUnique({ where: { id }, include: { items: true } });
      if (!sale) throw Object.assign(new Error('Venta no encontrada'), { status: 404 });
      if (sale.status === 'CANCELLED') throw Object.assign(new Error('La venta ya está cancelada'), { status: 400 });

      for (const item of sale.items) {
        await tx.product.update({ where: { id: item.productId }, data: { stock: { increment: item.quantity } } });
        await tx.inventoryMove.create({
          data: {
            productId: item.productId,
            type: 'RETURN',
            quantity: item.quantity,
            reason: `Cancelación de venta ${sale.folio}`,
            userId: req.user.id,
            refType: 'sale',
            refId: sale.id,
          },
        });
      }

      return tx.sale.update({ where: { id }, data: { status: 'CANCELLED' } });
    });

    await logAction({ userId: req.user.id, action: 'SALE_CANCEL', entity: 'Sale', entityId: id, ip: req.ip });

    res.json(result);
  } catch (err) {
    next(err);
  }
}

module.exports = { list, getById, create, cancel };
