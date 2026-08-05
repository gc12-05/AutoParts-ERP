const prisma = require('../config/prisma');
const { generateDocumentPdf } = require('../services/pdfService');
const { logAction } = require('../services/auditService');

async function generateFolio() {
  const count = await prisma.invoice.count();
  return `F-${String(count + 1).padStart(6, '0')}`;
}

async function list(req, res, next) {
  try {
    const invoices = await prisma.invoice.findMany({
      include: { client: true, sale: true },
      orderBy: { createdAt: 'desc' },
    });
    res.json(invoices);
  } catch (err) {
    next(err);
  }
}

/** Genera una factura a partir de una venta ya existente */
async function createFromSale(req, res, next) {
  try {
    const { saleId, fiscalRegime, usoCfdi } = req.body;

    const sale = await prisma.sale.findUnique({
      where: { id: Number(saleId) },
      include: { client: true, items: { include: { product: true } }, invoice: true },
    });
    if (!sale) return res.status(404).json({ message: 'Venta no encontrada' });
    if (!sale.clientId) return res.status(400).json({ message: 'La venta no tiene un cliente asociado, requerido para facturar' });
    if (sale.invoice) return res.status(409).json({ message: 'Esta venta ya fue facturada' });

    const folio = await generateFolio();

    const invoice = await prisma.invoice.create({
      data: {
        folio,
        saleId: sale.id,
        clientId: sale.clientId,
        total: sale.total,
        fiscalRegime,
        usoCfdi,
      },
      include: { client: true },
    });

    const pdfUrl = await generateDocumentPdf('invoice', {
      folio: invoice.folio,
      createdAt: invoice.createdAt,
      client: sale.client,
      items: sale.items,
      subtotal: sale.subtotal,
      tax: sale.tax,
      total: sale.total,
    });

    const updated = await prisma.invoice.update({ where: { id: invoice.id }, data: { pdfUrl } });

    await logAction({ userId: req.user.id, action: 'INVOICE_CREATE', entity: 'Invoice', entityId: invoice.id, ip: req.ip });
    res.status(201).json(updated);
  } catch (err) {
    next(err);
  }
}

module.exports = { list, createFromSale };
