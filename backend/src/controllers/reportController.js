const ExcelJS = require('exceljs');
const prisma = require('../config/prisma');

async function sendWorkbook(res, workbook, fileName) {
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
  await workbook.xlsx.write(res);
  res.end();
}

async function exportSales(req, res, next) {
  try {
    const { from, to } = req.query;
    const sales = await prisma.sale.findMany({
      where: {
        ...(from || to
          ? { createdAt: { ...(from && { gte: new Date(from) }), ...(to && { lte: new Date(to) }) } }
          : {}),
      },
      include: { client: true, createdBy: true, items: { include: { product: true } } },
      orderBy: { createdAt: 'desc' },
    });

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Ventas');
    sheet.columns = [
      { header: 'Folio', key: 'folio', width: 14 },
      { header: 'Fecha', key: 'date', width: 14 },
      { header: 'Cliente', key: 'client', width: 25 },
      { header: 'Vendedor', key: 'seller', width: 20 },
      { header: 'Subtotal', key: 'subtotal', width: 14 },
      { header: 'IVA', key: 'tax', width: 12 },
      { header: 'Total', key: 'total', width: 14 },
      { header: 'Ganancia', key: 'profit', width: 14 },
      { header: 'Estatus', key: 'status', width: 12 },
    ];
    sheet.getRow(1).font = { bold: true };

    sales.forEach((s) => {
      sheet.addRow({
        folio: s.folio,
        date: s.createdAt.toLocaleDateString('es-MX'),
        client: s.client?.name || 'Público general',
        seller: s.createdBy?.fullName,
        subtotal: Number(s.subtotal),
        tax: Number(s.tax),
        total: Number(s.total),
        profit: Number(s.profit),
        status: s.status,
      });
    });

    await sendWorkbook(res, workbook, `ventas_${Date.now()}.xlsx`);
  } catch (err) {
    next(err);
  }
}

async function exportInventory(req, res, next) {
  try {
    const products = await prisma.product.findMany({
      where: { active: true },
      include: { brand: true, category: true },
      orderBy: { name: 'asc' },
    });

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Inventario');
    sheet.columns = [
      { header: 'SKU', key: 'sku', width: 14 },
      { header: 'Nombre', key: 'name', width: 30 },
      { header: 'Marca', key: 'brand', width: 16 },
      { header: 'Categoría', key: 'category', width: 16 },
      { header: 'Costo', key: 'cost', width: 12 },
      { header: 'Precio', key: 'price', width: 12 },
      { header: 'Stock', key: 'stock', width: 10 },
      { header: 'Stock mínimo', key: 'minStock', width: 12 },
      { header: 'Ubicación', key: 'warehouseZone', width: 14 },
    ];
    sheet.getRow(1).font = { bold: true };

    products.forEach((p) => {
      sheet.addRow({
        sku: p.sku,
        name: p.name,
        brand: p.brand?.name,
        category: p.category?.name,
        cost: Number(p.cost),
        price: Number(p.price),
        stock: p.stock,
        minStock: p.minStock,
        warehouseZone: p.warehouseZone,
      });
    });

    await sendWorkbook(res, workbook, `inventario_${Date.now()}.xlsx`);
  } catch (err) {
    next(err);
  }
}

async function exportPurchases(req, res, next) {
  try {
    const purchases = await prisma.purchase.findMany({
      include: { supplier: true },
      orderBy: { createdAt: 'desc' },
    });

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Compras');
    sheet.columns = [
      { header: 'Folio', key: 'folio', width: 14 },
      { header: 'Fecha', key: 'date', width: 14 },
      { header: 'Proveedor', key: 'supplier', width: 25 },
      { header: 'Total', key: 'total', width: 14 },
      { header: 'Estatus', key: 'status', width: 12 },
    ];
    sheet.getRow(1).font = { bold: true };

    purchases.forEach((p) => {
      sheet.addRow({
        folio: p.folio,
        date: p.createdAt.toLocaleDateString('es-MX'),
        supplier: p.supplier?.name,
        total: Number(p.total),
        status: p.status,
      });
    });

    await sendWorkbook(res, workbook, `compras_${Date.now()}.xlsx`);
  } catch (err) {
    next(err);
  }
}

module.exports = { exportSales, exportInventory, exportPurchases };
