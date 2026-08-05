const prisma = require('../config/prisma');
const { generateDocumentPdf } = require('../services/pdfService');
const { logAction } = require('../services/auditService');

async function generateFolio() {
  const count = await prisma.quote.count();
  return `Q-${String(count + 1).padStart(6, '0')}`;
}

async function list(req, res, next) {
  try {
    const quotes = await prisma.quote.findMany({
      include: { client: true, createdBy: { select: { fullName: true } } },
      orderBy: { createdAt: 'desc' },
    });
    res.json(quotes);
  } catch (err) {
    next(err);
  }
}

async function getById(req, res, next) {
  try {
    const quote = await prisma.quote.findUnique({
      where: { id: Number(req.params.id) },
      include: { client: true, items: { include: { product: true } } },
    });
    if (!quote) return res.status(404).json({ message: 'Cotización no encontrada' });
    res.json(quote);
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  try {
    const { clientId, items, taxRate = 0.16, validDays = 15 } = req.body;
    if (!items?.length) return res.status(400).json({ message: 'La cotización debe incluir al menos un producto' });

    let subtotal = 0;
    const itemsData = [];
    for (const item of items) {
      const product = await prisma.product.findUnique({ where: { id: item.productId } });
      if (!product) return res.status(400).json({ message: `Producto ${item.productId} no existe` });
      const unitPrice = item.unitPrice ?? Number(product.price);
      const lineSubtotal = unitPrice * item.quantity;
      subtotal += lineSubtotal;
      itemsData.push({ productId: product.id, quantity: item.quantity, unitPrice, subtotal: lineSubtotal });
    }

    const tax = subtotal * taxRate;
    const total = subtotal + tax;
    const folio = await generateFolio();
    const validUntil = new Date();
    validUntil.setDate(validUntil.getDate() + Number(validDays));

    const quote = await prisma.quote.create({
      data: {
        folio,
        clientId: Number(clientId),
        subtotal,
        tax,
        total,
        validUntil,
        createdById: req.user.id,
        items: { create: itemsData },
      },
      include: { client: true, items: { include: { product: true } } },
    });

    await logAction({ userId: req.user.id, action: 'QUOTE_CREATE', entity: 'Quote', entityId: quote.id, ip: req.ip });
    res.status(201).json(quote);
  } catch (err) {
    next(err);
  }
}

/** Genera (o regenera) el PDF de una cotización existente */
async function generatePdf(req, res, next) {
  try {
    const quote = await prisma.quote.findUnique({
      where: { id: Number(req.params.id) },
      include: { client: true, items: { include: { product: true } } },
    });
    if (!quote) return res.status(404).json({ message: 'Cotización no encontrada' });

    const pdfUrl = await generateDocumentPdf('quote', quote);
    const updated = await prisma.quote.update({ where: { id: quote.id }, data: { pdfUrl, status: 'SENT' } });

    await logAction({ userId: req.user.id, action: 'QUOTE_PDF', entity: 'Quote', entityId: quote.id, ip: req.ip });
    res.json({ pdfUrl: updated.pdfUrl });
  } catch (err) {
    next(err);
  }
}

module.exports = { list, getById, create, generatePdf };
