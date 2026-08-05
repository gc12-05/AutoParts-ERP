const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

const pdfDir = path.join(__dirname, '..', 'uploads', 'pdf');
fs.mkdirSync(pdfDir, { recursive: true });

const money = (n) => `$${Number(n).toFixed(2)}`;

/**
 * Genera un PDF de cotización o factura. Devuelve la ruta relativa pública.
 * @param {'quote'|'invoice'} kind
 */
function generateDocumentPdf(kind, doc) {
  return new Promise((resolve, reject) => {
    const fileName = `${kind}-${doc.folio}.pdf`;
    const filePath = path.join(pdfDir, fileName);
    const pdf = new PDFDocument({ margin: 50 });
    const stream = fs.createWriteStream(filePath);
    pdf.pipe(stream);

    // Encabezado
    pdf.fontSize(20).text('AutoParts ERP', { align: 'left' });
    pdf.fontSize(10).fillColor('#666').text('Refacciones y autopartes', { align: 'left' });
    pdf.moveDown();
    pdf.fillColor('#000').fontSize(16).text(kind === 'quote' ? 'COTIZACIÓN' : 'FACTURA', { align: 'right' });
    pdf.fontSize(10).text(`Folio: ${doc.folio}`, { align: 'right' });
    pdf.text(`Fecha: ${new Date(doc.createdAt || Date.now()).toLocaleDateString('es-MX')}`, { align: 'right' });
    pdf.moveDown();

    // Cliente
    pdf.fontSize(12).text('Cliente:', { underline: true });
    pdf.fontSize(10).text(doc.client?.name || 'N/A');
    if (doc.client?.rfc) pdf.text(`RFC: ${doc.client.rfc}`);
    if (doc.client?.email) pdf.text(doc.client.email);
    pdf.moveDown();

    // Tabla de items
    const tableTop = pdf.y;
    pdf.fontSize(10).text('Producto', 50, tableTop, { bold: true });
    pdf.text('Cant.', 300, tableTop);
    pdf.text('P. Unit.', 370, tableTop);
    pdf.text('Subtotal', 460, tableTop);
    pdf.moveTo(50, tableTop + 15).lineTo(550, tableTop + 15).stroke();

    let y = tableTop + 22;
    (doc.items || []).forEach((item) => {
      const name = item.product?.name || `Producto #${item.productId}`;
      pdf.text(name, 50, y, { width: 240 });
      pdf.text(String(item.quantity), 300, y);
      pdf.text(money(item.unitPrice), 370, y);
      pdf.text(money(item.subtotal), 460, y);
      y += 20;
    });

    pdf.moveTo(50, y + 5).lineTo(550, y + 5).stroke();
    y += 15;
    pdf.text(`Subtotal: ${money(doc.subtotal)}`, 370, y);
    y += 15;
    pdf.text(`IVA: ${money(doc.tax)}`, 370, y);
    y += 15;
    pdf.fontSize(12).text(`Total: ${money(doc.total)}`, 370, y);

    pdf.moveDown(3);
    pdf.fontSize(8).fillColor('#888').text('Generado automáticamente por AutoParts ERP.', 50, pdf.y, { align: 'center' });

    pdf.end();
    stream.on('finish', () => resolve(`/uploads/pdf/${fileName}`));
    stream.on('error', reject);
  });
}

module.exports = { generateDocumentPdf };
