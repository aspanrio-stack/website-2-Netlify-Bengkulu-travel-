import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { formatRp, type Order } from './types';
import { sanitize } from './ticket-pdf';

export async function generateInvoicePDF(order: {
  id: string; name: string; phone: string; email?: string;
  route: string; date: string; passengers: number;
  harga: number; kodeUnik: number; total: number;
  paymentMethod: string; status: string;
  createdAt: string; confirmedAt?: string;
  pickup: string; dropoff?: string; departureTime?: string;
}): Promise<Buffer> {
  const pdfDoc = await PDFDocument.create();
  const stamp = new Date(order.confirmedAt || order.createdAt);
  pdfDoc.setCreationDate(stamp);
  pdfDoc.setModificationDate(stamp);
  const page   = pdfDoc.addPage([595, 842]); // A4

  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontReg  = await pdfDoc.embedFont(StandardFonts.Helvetica);

  const { width, height } = page.getSize();
  const margin   = 48;
  const contentW = width - margin * 2;

  // Warna
  const blue    = rgb(0.118, 0.306, 0.847); // #1e4ed8
  const blueLt  = rgb(0.239, 0.455, 0.965); // #3d74f6
  const white   = rgb(1, 1, 1);
  const dark    = rgb(0.059, 0.090, 0.161);
  const gray    = rgb(0.392, 0.455, 0.545);
  const bgLight = rgb(0.976, 0.980, 0.988);
  const green   = rgb(0.086, 0.643, 0.361);
  const lineClr = rgb(0.878, 0.910, 0.941);

  // ── Header ──
  page.drawRectangle({ x: 0, y: height - 130, width, height: 130, color: blue });
  page.drawRectangle({ x: margin, y: height - 100, width: 44, height: 44, color: blueLt });
  page.drawText('T', { x: margin + 14, y: height - 84, size: 22, font: fontBold, color: white });
  page.drawText('Travel Bengkulu', { x: margin + 56, y: height - 72, size: 18, font: fontBold, color: white });
  page.drawText('INVOICE RESMI', { x: margin + 56, y: height - 90, size: 10, font: fontReg, color: rgb(0.75, 0.85, 1.0) });

  // No. invoice di kanan atas
  page.drawText('NO. INVOICE', { x: width - margin - 100, y: height - 62, size: 8, font: fontBold, color: rgb(0.75, 0.85, 1.0) });
  page.drawText(`INV-${sanitize(order.id)}`, { x: width - margin - 100, y: height - 76, size: 9, font: fontBold, color: white });

  let y = height - 150;

  // ── Info invoice & pelanggan (2 kolom) ──
  const col2 = margin + contentW / 2 + 8;

  page.drawText('DITAGIHKAN KEPADA:', { x: margin, y, size: 8, font: fontBold, color: gray });
  page.drawText('INFORMASI INVOICE:', { x: col2, y, size: 8, font: fontBold, color: gray });
  y -= 14;

  // Kolom kiri: data pelanggan
  page.drawText(sanitize(order.name), { x: margin, y, size: 11, font: fontBold, color: dark });
  y -= 14;
  page.drawText(sanitize(order.phone), { x: margin, y, size: 9, font: fontReg, color: gray });
  y -= 12;
  if (order.email) {
    page.drawText(sanitize(order.email), { x: margin, y, size: 9, font: fontReg, color: gray });
    y -= 12;
  }

  // Kolom kanan: info invoice
  const infoY = height - 164;
  const infoRows: [string, string][] = [
    ['No. Invoice',   `INV-${sanitize(order.id)}`],
    ['Tanggal',       new Date(order.createdAt).toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' })],
    ['Status',        order.status === 'success' ? 'LUNAS' : 'MENUNGGU'],
    ['Metode Bayar',  order.paymentMethod === 'qris' ? 'QRIS' : 'Tunai'],
  ];
  infoRows.forEach(([label, val], i) => {
    const ry = infoY - i * 14;
    page.drawText(label, { x: col2, y: ry, size: 8, font: fontReg, color: gray });
    page.drawText(sanitize(val), { x: col2 + 80, y: ry, size: 8, font: fontBold, color: dark });
  });

  y = Math.min(y, infoY - infoRows.length * 14) - 20;

  // ── Separator ──
  page.drawLine({ start: { x: margin, y }, end: { x: width - margin, y }, thickness: 0.5, color: lineClr });
  y -= 20;

  // ── Detail perjalanan ──
  page.drawText('DETAIL PERJALANAN', { x: margin, y, size: 8, font: fontBold, color: gray });
  y -= 14;

  // Pisah rute: support '→', '->', ' ke '
  const rawRoute = order.route || '';
  const routeParts = rawRoute.includes('→')
    ? rawRoute.split('→').map(s => s.trim())
    : rawRoute.includes('->')
    ? rawRoute.split('->').map(s => s.trim())
    : rawRoute.includes(' ke ')
    ? rawRoute.split(' ke ').map(s => s.trim())
    : [rawRoute, ''];
  const routeDisplay = sanitize(`${routeParts[0]} -> ${routeParts[1] || ''}`);

  const tripRows: [string, string][] = [
    ['Rute',          routeDisplay],
    ['Tanggal',       sanitize(order.date)],
    ...(order.departureTime ? [['Jam Berangkat', sanitize(order.departureTime)] as [string, string]] : []),
    ['Penumpang',     `${order.passengers} orang`],
    ['Jemput di',     sanitize(order.pickup)],
    ['Antar ke',      sanitize(order.dropoff || '-')],
  ];

  const tripH = tripRows.length * 18 + 16;
  page.drawRectangle({ x: margin, y: y - tripH, width: contentW, height: tripH, color: bgLight });
  tripRows.forEach(([label, val], i) => {
    const ry = y - 12 - i * 18;
    page.drawText(label, { x: margin + 12, y: ry, size: 9, font: fontReg, color: gray });
    const display = val.length > 40 ? val.slice(0, 40) + '...' : val;
    page.drawText(display, { x: margin + 160, y: ry, size: 9, font: fontBold, color: dark });
  });
  y -= tripH + 20;

  // ── Rincian biaya ──
  page.drawText('RINCIAN BIAYA', { x: margin, y, size: 8, font: fontBold, color: gray });
  y -= 14;

  // Header tabel biaya
  page.drawRectangle({ x: margin, y: y - 20, width: contentW, height: 22, color: blue });
  page.drawText('Deskripsi', { x: margin + 12, y: y - 14, size: 9, font: fontBold, color: white });
  page.drawText('Jumlah', { x: width - margin - 100, y: y - 14, size: 9, font: fontBold, color: white });
  y -= 22;

  // Baris biaya
  const biayaRows: [string, string][] = [
    [`Tiket perjalanan ${routeDisplay} (${order.passengers} penumpang)`, sanitize(formatRp(order.harga * order.passengers))],
    ['Kode unik pembayaran', `+ ${sanitize(formatRp(order.kodeUnik))}`],
  ];

  biayaRows.forEach(([desc, val], i) => {
    const rowY = y - 14 - i * 22;
    const bg = i % 2 === 0 ? white : bgLight;
    page.drawRectangle({ x: margin, y: rowY - 8, width: contentW, height: 22, color: bg });
    const descDisplay = desc.length > 55 ? desc.slice(0, 55) + '...' : desc;
    page.drawText(descDisplay, { x: margin + 12, y: rowY, size: 9, font: fontReg, color: dark });
    page.drawText(val, { x: width - margin - 100, y: rowY, size: 9, font: fontBold, color: dark });
  });
  y -= biayaRows.length * 22 + 4;

  // Total
  page.drawLine({ start: { x: margin, y }, end: { x: width - margin, y }, thickness: 0.5, color: lineClr });
  y -= 4;
  page.drawRectangle({ x: margin, y: y - 36, width: contentW, height: 38, color: blue });
  page.drawText('TOTAL PEMBAYARAN', { x: margin + 12, y: y - 14, size: 10, font: fontBold, color: rgb(0.75, 0.85, 1.0) });
  page.drawText(sanitize(formatRp(order.total)), { x: width - margin - 130, y: y - 14, size: 16, font: fontBold, color: white });
  y -= 52;

  // ── Status pembayaran ──
  if (order.status === 'success') {
    page.drawRectangle({ x: margin, y: y - 28, width: contentW, height: 34, color: rgb(0.94, 0.99, 0.96), borderColor: rgb(0.53, 0.94, 0.65), borderWidth: 1 });
    page.drawText('LUNAS - Pembayaran telah dikonfirmasi', { x: margin + 16, y: y - 10, size: 11, font: fontBold, color: green });
    if (order.confirmedAt) {
      const confDate = new Date(order.confirmedAt).toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
      page.drawText(`Dikonfirmasi pada: ${sanitize(confDate)}`, { x: margin + 16, y: y - 22, size: 8, font: fontReg, color: green });
    }
    y -= 46;
  }

  // ── Catatan ──
  y -= 8;
  page.drawLine({ start: { x: margin, y }, end: { x: width - margin, y }, thickness: 0.5, color: lineClr });
  y -= 16;
  page.drawText('Catatan:', { x: margin, y, size: 8, font: fontBold, color: gray });
  y -= 12;
  [
    '- Invoice ini adalah bukti resmi tagihan pembayaran perjalanan Travel Bengkulu.',
    '- Simpan invoice ini sebagai referensi jika ada pertanyaan.',
    '- Untuk pertanyaan, hubungi kami di 0852-6864-5461 atau cs@bengkulutravel.com',
  ].forEach((line, i) => {
    page.drawText(line, { x: margin, y: y - i * 12, size: 8, font: fontReg, color: gray });
  });
  y -= 48;

  // ── Footer ──
  page.drawLine({ start: { x: margin, y }, end: { x: width - margin, y }, thickness: 0.5, color: lineClr });
  y -= 14;
  page.drawText('Travel Bengkulu  |  BTN Air Bang Curup, Bengkulu', { x: margin, y, size: 8, font: fontReg, color: gray });
  page.drawText('bengkulutravel.com  |  cs@bengkulutravel.com  |  0852-6864-5461', { x: margin, y: y - 12, size: 8, font: fontReg, color: gray });

  const pdfBytes = await pdfDoc.save();
  return Buffer.from(pdfBytes);
}
