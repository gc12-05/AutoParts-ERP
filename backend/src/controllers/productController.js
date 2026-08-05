const QRCode = require('qrcode');
const path = require('path');
const fs = require('fs');
const prisma = require('../config/prisma');
const { logAction } = require('../services/auditService');

const qrDir = path.join(__dirname, '..', 'uploads', 'qrcodes');
fs.mkdirSync(qrDir, { recursive: true });

async function list(req, res, next) {
  try {
    const { search, categoryId, brandId, lowStock, page = 1, pageSize = 20 } = req.query;

    const where = {
      active: true,
      ...(search && {
        OR: [
          { name: { contains: search, mode: 'insensitive' } },
          { sku: { contains: search, mode: 'insensitive' } },
          { barcode: { contains: search, mode: 'insensitive' } },
          { model: { contains: search, mode: 'insensitive' } },
        ],
      }),
      ...(categoryId && { categoryId: Number(categoryId) }),
      ...(brandId && { brandId: Number(brandId) }),
    };

    const products = await prisma.product.findMany({
      where,
      include: { brand: true, category: true },
      orderBy: { name: 'asc' },
      skip: (Number(page) - 1) * Number(pageSize),
      take: Number(pageSize),
    });

    const filtered = lowStock === 'true' ? products.filter((p) => p.stock <= p.minStock) : products;
    const total = await prisma.product.count({ where });

    res.json({ data: filtered, total, page: Number(page), pageSize: Number(pageSize) });
  } catch (err) {
    next(err);
  }
}

async function getById(req, res, next) {
  try {
    const product = await prisma.product.findUnique({
      where: { id: Number(req.params.id) },
      include: { brand: true, category: true },
    });
    if (!product) return res.status(404).json({ message: 'Producto no encontrado' });
    res.json(product);
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  try {
    const { name, model, sku, barcode, brandId, categoryId, cost, price, stock, minStock, warehouseZone } = req.body;

    const photoUrl = req.file ? `/uploads/products/${req.file.filename}` : null;

    // Genera el código QR a partir del SKU y lo guarda como imagen estática
    const qrFileName = `${sku}.png`;
    const qrFilePath = path.join(qrDir, qrFileName);
    await QRCode.toFile(qrFilePath, sku, { width: 300 });

    const product = await prisma.product.create({
      data: {
        name,
        model,
        sku,
        barcode: barcode || null,
        qrCode: sku,
        brandId: Number(brandId),
        categoryId: Number(categoryId),
        cost: Number(cost),
        price: Number(price),
        stock: Number(stock) || 0,
        minStock: Number(minStock) || 5,
        warehouseZone,
        photoUrl,
      },
    });

    if (product.stock > 0) {
      await prisma.inventoryMove.create({
        data: {
          productId: product.id,
          type: 'IN',
          quantity: product.stock,
          reason: 'Alta inicial de producto',
          userId: req.user.id,
          refType: 'manual',
        },
      });
    }

    await logAction({ userId: req.user.id, action: 'PRODUCT_CREATE', entity: 'Product', entityId: product.id, ip: req.ip });

    res.status(201).json({ ...product, qrUrl: `/uploads/qrcodes/${qrFileName}` });
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const id = Number(req.params.id);
    const { name, model, barcode, brandId, categoryId, cost, price, minStock, warehouseZone } = req.body;

    const data = {
      name,
      model,
      barcode: barcode || null,
      brandId: brandId ? Number(brandId) : undefined,
      categoryId: categoryId ? Number(categoryId) : undefined,
      cost: cost !== undefined ? Number(cost) : undefined,
      price: price !== undefined ? Number(price) : undefined,
      minStock: minStock !== undefined ? Number(minStock) : undefined,
      warehouseZone,
    };

    if (req.file) data.photoUrl = `/uploads/products/${req.file.filename}`;

    const product = await prisma.product.update({ where: { id }, data });

    await logAction({ userId: req.user.id, action: 'PRODUCT_UPDATE', entity: 'Product', entityId: id, ip: req.ip });

    res.json(product);
  } catch (err) {
    next(err);
  }
}

async function adjustStock(req, res, next) {
  try {
    const id = Number(req.params.id);
    const { quantity, reason } = req.body; // quantity puede ser positivo o negativo

    const product = await prisma.$transaction(async (tx) => {
      const updated = await tx.product.update({
        where: { id },
        data: { stock: { increment: Number(quantity) } },
      });

      await tx.inventoryMove.create({
        data: {
          productId: id,
          type: 'ADJUSTMENT',
          quantity: Number(quantity),
          reason: reason || 'Ajuste manual de inventario',
          userId: req.user.id,
          refType: 'manual',
        },
      });

      return updated;
    });

    await logAction({ userId: req.user.id, action: 'STOCK_ADJUST', entity: 'Product', entityId: id, detail: { quantity, reason }, ip: req.ip });

    res.json(product);
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    const id = Number(req.params.id);
    await prisma.product.update({ where: { id }, data: { active: false } });
    await logAction({ userId: req.user.id, action: 'PRODUCT_DEACTIVATE', entity: 'Product', entityId: id, ip: req.ip });
    res.json({ message: 'Producto desactivado' });
  } catch (err) {
    next(err);
  }
}

async function findByCode(req, res, next) {
  // Usado por el escáner QR / código de barras: busca por sku, barcode o qrCode
  try {
    const { code } = req.params;
    const product = await prisma.product.findFirst({
      where: { OR: [{ sku: code }, { barcode: code }, { qrCode: code }] },
      include: { brand: true, category: true },
    });
    if (!product) return res.status(404).json({ message: 'Producto no encontrado para ese código' });
    res.json(product);
  } catch (err) {
    next(err);
  }
}

module.exports = { list, getById, create, update, adjustStock, remove, findByCode };
