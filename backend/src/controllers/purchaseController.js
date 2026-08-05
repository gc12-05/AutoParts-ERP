const prisma = require('../config/prisma');
const { logAction } = require('../services/auditService');

async function generateFolio() {
  const count = await prisma.purchase.count();
  return `C-${String(count + 1).padStart(6, '0')}`;
}

async function list(req, res, next) {
  try {
    const { supplierId, status, page = 1, pageSize = 20 } = req.query;
    const where = {
      ...(supplierId && { supplierId: Number(supplierId) }),
      ...(status && { status }),
    };
    const [data, total] = await Promise.all([
      prisma.purchase.findMany({
        where,
        include: { supplier: true, createdBy: { select: { fullName: true } }, items: true },
        orderBy: { createdAt: 'desc' },
        skip: (Number(page) - 1) * Number(pageSize),
        take: Number(pageSize),
      }),
      prisma.purchase.count({ where }),
    ]);
    res.json({ data, total, page: Number(page), pageSize: Number(pageSize) });
  } catch (err) {
    next(err);
  }
}

async function getById(req, res, next) {
  try {
    const purchase = await prisma.purchase.findUnique({
      where: { id: Number(req.params.id) },
      include: { supplier: true, createdBy: true, items: { include: { product: true } } },
    });
    if (!purchase) return res.status(404).json({ message: 'Compra no encontrada' });
    res.json(purchase);
  } catch (err) {
    next(err);
  }
}

/**
 * Crea una orden de compra. Si status = RECEIVED se incrementa el stock
 * inmediatamente; de lo contrario queda PENDING y se recibe después.
 */
async function create(req, res, next) {
  try {
    const { supplierId, items, receiveNow = true } = req.body;
    if (!items || !items.length) {
      return res.status(400).json({ message: 'La compra debe incluir al menos un producto' });
    }

    const result = await prisma.$transaction(async (tx) => {
      let total = 0;
      const purchaseItemsData = items.map((item) => {
        const subtotal = item.unitCost * item.quantity;
        total += subtotal;
        return { productId: item.productId, quantity: item.quantity, unitCost: item.unitCost, subtotal };
      });

      const folio = await generateFolio();
      const purchase = await tx.purchase.create({
        data: {
          folio,
          supplierId: Number(supplierId),
          status: receiveNow ? 'RECEIVED' : 'PENDING',
          total,
          createdById: req.user.id,
          items: { create: purchaseItemsData },
        },
        include: { items: true },
      });

      if (receiveNow) {
        for (const item of purchaseItemsData) {
          await tx.product.update({ where: { id: item.productId }, data: { stock: { increment: item.quantity }, cost: item.unitCost } });
          await tx.inventoryMove.create({
            data: {
              productId: item.productId,
              type: 'IN',
              quantity: item.quantity,
              reason: `Compra ${folio}`,
              userId: req.user.id,
              refType: 'purchase',
              refId: purchase.id,
            },
          });
        }
      }

      return purchase;
    });

    await logAction({ userId: req.user.id, action: 'PURCHASE_CREATE', entity: 'Purchase', entityId: result.id, ip: req.ip });
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

async function receive(req, res, next) {
  try {
    const id = Number(req.params.id);

    const result = await prisma.$transaction(async (tx) => {
      const purchase = await tx.purchase.findUnique({ where: { id }, include: { items: true } });
      if (!purchase) throw Object.assign(new Error('Compra no encontrada'), { status: 404 });
      if (purchase.status === 'RECEIVED') throw Object.assign(new Error('La compra ya fue recibida'), { status: 400 });

      for (const item of purchase.items) {
        await tx.product.update({ where: { id: item.productId }, data: { stock: { increment: item.quantity }, cost: item.unitCost } });
        await tx.inventoryMove.create({
          data: {
            productId: item.productId,
            type: 'IN',
            quantity: item.quantity,
            reason: `Recepción de compra ${purchase.folio}`,
            userId: req.user.id,
            refType: 'purchase',
            refId: purchase.id,
          },
        });
      }

      return tx.purchase.update({ where: { id }, data: { status: 'RECEIVED' } });
    });

    await logAction({ userId: req.user.id, action: 'PURCHASE_RECEIVE', entity: 'Purchase', entityId: id, ip: req.ip });
    res.json(result);
  } catch (err) {
    next(err);
  }
}

module.exports = { list, getById, create, receive };
