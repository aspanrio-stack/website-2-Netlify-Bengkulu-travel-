import { formatRp, type Order } from './types';

export function generateTicketEmailHTML(order: Order): string {
  const dep = order.departureTime ?? '';
  return `<!DOCTYPE html>
<html lang="id">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f8fafc;font-family:Arial,Helvetica,sans-serif;">
<div style="max-width:560px;margin:32px auto;background:white;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);">

  <div style="background:linear-gradient(135deg,#0f766e,#0d9488);padding:32px 24px;text-align:center;">
    <div style="width:56px;height:56px;background:rgba(255,255,255,0.2);border-radius:14px;display:inline-flex;align-items:center;justify-content:center;font-size:28px;margin-bottom:12px;">🎫</div>
    <h1 style="color:white;font-size:22px;font-weight:800;margin:0 0 4px;">Tiket Perjalanan Dikonfirmasi!</h1>
    <p style="color:rgba(255,255,255,0.85);font-size:13px;margin:0;">Travel Bengkulu &middot; Tiket Resmi</p>
  </div>

  <div style="padding:28px 24px;">
    <p style="color:#334155;font-size:14px;margin:0 0 20px;">Halo <strong>${order.name}</strong>, pembayaran Anda telah kami konfirmasi ✅</p>

    <div style="background:#f0fdf9;border:1px solid #99f6e4;border-radius:10px;padding:16px;margin-bottom:20px;">
      <p style="color:#134e4a;font-size:11px;font-weight:700;text-transform:uppercase;margin:0 0 4px;">No. Pesanan</p>
      <p style="color:#0f766e;font-size:20px;font-weight:800;letter-spacing:1px;margin:0;font-family:monospace;">${order.id}</p>
    </div>

    <table style="width:100%;border-collapse:collapse;font-size:13px;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;margin-bottom:20px;">
      ${[
        ['🚗 Rute', order.route],
        ['📅 Tanggal', order.date],
        ...(dep ? [['🕐 Jam Berangkat', dep]] : []),
        ['👥 Penumpang', `${order.passengers} orang`],
        ['📍 Jemput di', order.pickup],
        ...(order.dropoff ? [['🏁 Antar ke', order.dropoff]] : []),
      ].map(([l, v], i) => `
      <tr style="background:${i % 2 === 0 ? '#f8fafc' : 'white'}">
        <td style="padding:10px 12px;color:#64748b;width:38%;">${l}</td>
        <td style="padding:10px 12px;font-weight:600;color:#1e293b;">${v}</td>
      </tr>`).join('')}
    </table>

    <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:20px;">
      <tr>
        <td style="padding:6px 0;color:#64748b;">Harga Tiket (${order.passengers} pax)</td>
        <td style="padding:6px 0;text-align:right;font-weight:600;">${formatRp(order.harga * order.passengers)}</td>
      </tr>
      ${order.kodeUnik > 0 ? `<tr>
        <td style="padding:6px 0;color:#64748b;">Kode Unik</td>
        <td style="padding:6px 0;text-align:right;font-weight:600;">+${formatRp(order.kodeUnik)}</td>
      </tr>` : ''}
      <tr style="border-top:2px solid #e2e8f0;">
        <td style="padding:12px 0;font-weight:700;color:#1e293b;">Total Pembayaran</td>
        <td style="padding:12px 0;text-align:right;font-size:20px;font-weight:800;color:#0f766e;">${formatRp(order.total)}</td>
      </tr>
    </table>

    <div style="background:#fffbeb;border-left:4px solid #f59e0b;border-radius:8px;padding:16px;margin-bottom:24px;">
      <p style="color:#92400e;font-size:13px;font-weight:700;margin:0 0 8px;">📋 Instruksi Penting:</p>
      <ul style="color:#78350f;font-size:12px;margin:0;padding-left:18px;line-height:1.8;">
        <li>Tunjukkan email ini atau nomor pesanan kepada driver</li>
        <li>Siapkan diri <strong>15 menit sebelum</strong> waktu penjemputan</li>
        <li>Driver akan menghubungi Anda sebelum tiba</li>
        <li>Bawa identitas diri (KTP/SIM)</li>
      </ul>
    </div>

    <p style="color:#64748b;font-size:12px;text-align:center;margin:0 0 16px;">
      📎 <strong>Tiket PDF</strong> terlampir &mdash; simpan sebagai bukti perjalanan.
    </p>

    <div style="text-align:center;">
      <a href="https://wa.me/6285268645461" style="display:inline-block;background:#22c55e;color:white;font-size:13px;font-weight:700;padding:12px 24px;border-radius:10px;text-decoration:none;">
        💬 WhatsApp: 0852-6864-5461
      </a>
      <p style="color:#94a3b8;font-size:11px;margin:10px 0 0;">cs@bengkulutravel.com &middot; bengkulutravel.com</p>
    </div>
  </div>

  <div style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:16px;text-align:center;">
    <p style="color:#94a3b8;font-size:11px;margin:0;">&copy; ${new Date().getFullYear()} Travel Bengkulu &middot; BTN Air Bang Curup, Bengkulu</p>
  </div>
</div>
</body>
</html>`;
}

export function generateInvoiceHTML(order: {
  id: string; name: string; phone: string; email?: string;
  route: string; date: string; passengers: number;
  harga: number; kodeUnik: number; total: number;
  paymentMethod: string; status: string;
  createdAt: string; confirmedAt?: string;
  pickup: string; dropoff?: string; departureTime?: string;
}) {
  const tanggalInvoice = new Date(order.createdAt).toLocaleDateString('id-ID', {
    day: '2-digit', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta',
  });
  const statusLabel = order.status === 'success' ? 'LUNAS' : 'MENUNGGU';
  const statusColor = order.status === 'success' ? '#16a34a' : '#d97706';
  const metodeBayar = order.paymentMethod === 'qris' ? 'QRIS' : 'Tunai';

  return `<!DOCTYPE html>
<html lang="id">
<head><meta charset="UTF-8"><title>Invoice Travel Bengkulu - INV-${order.id}</title></head>
<body style="margin:0;padding:0;background:#f1f5f9;font-family:'Segoe UI',Arial,sans-serif;">
<div style="max-width:600px;margin:0 auto;padding:24px 16px;">

  <!-- Header -->
  <div style="background:linear-gradient(135deg,#1e40af,#3b82f6);border-radius:16px 16px 0 0;padding:28px;">
    <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:12px;">
      <div>
        <div style="background:rgba(255,255,255,0.2);width:44px;height:44px;border-radius:10px;display:inline-flex;align-items:center;justify-content:center;margin-bottom:8px;">
          <span style="color:white;font-size:22px;font-weight:900;">T</span>
        </div>
        <h1 style="color:white;font-size:20px;font-weight:800;margin:0 0 2px;">Travel Bengkulu</h1>
        <p style="color:rgba(255,255,255,0.75);font-size:12px;margin:0;">INVOICE RESMI</p>
      </div>
      <div style="text-align:right;">
        <p style="color:rgba(255,255,255,0.7);font-size:10px;font-weight:700;letter-spacing:1px;margin:0 0 4px;">NO. INVOICE</p>
        <p style="color:white;font-size:14px;font-weight:800;margin:0;font-family:monospace;">INV-${order.id}</p>
        <p style="color:rgba(255,255,255,0.7);font-size:11px;margin:4px 0 0;">${tanggalInvoice}</p>
      </div>
    </div>
  </div>

  <div style="background:white;padding:28px;border:1px solid #e2e8f0;border-top:none;">

    <!-- Info pelanggan & invoice -->
    <table style="width:100%;border-collapse:collapse;margin-bottom:24px;">
      <tr>
        <td style="width:50%;vertical-align:top;">
          <p style="color:#64748b;font-size:10px;font-weight:700;letter-spacing:1px;margin:0 0 8px;">DITAGIHKAN KEPADA</p>
          <p style="color:#0f172a;font-size:14px;font-weight:700;margin:0 0 4px;">${order.name}</p>
          <p style="color:#64748b;font-size:12px;margin:0 0 2px;">${order.phone}</p>
          ${order.email ? `<p style="color:#64748b;font-size:12px;margin:0;">${order.email}</p>` : ''}
        </td>
        <td style="width:50%;vertical-align:top;">
          <p style="color:#64748b;font-size:10px;font-weight:700;letter-spacing:1px;margin:0 0 8px;">INFORMASI INVOICE</p>
          <table style="border-collapse:collapse;font-size:12px;">
            <tr><td style="color:#64748b;padding:2px 12px 2px 0;">Status</td><td style="font-weight:700;color:${statusColor};">${statusLabel}</td></tr>
            <tr><td style="color:#64748b;padding:2px 12px 2px 0;">Metode</td><td style="font-weight:600;color:#0f172a;">${metodeBayar}</td></tr>
            <tr><td style="color:#64748b;padding:2px 12px 2px 0;">No. Pesanan</td><td style="font-weight:600;color:#0f172a;font-family:monospace;">${order.id}</td></tr>
          </table>
        </td>
      </tr>
    </table>

    <hr style="border:none;border-top:1px solid #e2e8f0;margin:0 0 20px;">

    <!-- Detail perjalanan -->
    <p style="color:#64748b;font-size:10px;font-weight:700;letter-spacing:1px;margin:0 0 10px;">DETAIL PERJALANAN</p>
    <div style="background:#f8fafc;border-radius:10px;padding:14px;margin-bottom:20px;">
      <p style="color:#1e40af;font-size:15px;font-weight:800;text-align:center;margin:0 0 10px;">${order.route}</p>
      <table style="width:100%;border-collapse:collapse;font-size:12px;">
        <tr><td style="color:#64748b;padding:4px 0;width:35%;">Tanggal</td><td style="color:#0f172a;font-weight:600;">${order.date}</td></tr>
        ${order.departureTime ? `<tr><td style="color:#64748b;padding:4px 0;">Jam Berangkat</td><td style="color:#0f172a;font-weight:600;">${order.departureTime}</td></tr>` : ''}
        <tr><td style="color:#64748b;padding:4px 0;">Penumpang</td><td style="color:#0f172a;font-weight:600;">${order.passengers} orang</td></tr>
        <tr><td style="color:#64748b;padding:4px 0;">Jemput di</td><td style="color:#0f172a;font-weight:600;">${order.pickup}</td></tr>
        ${order.dropoff ? `<tr><td style="color:#64748b;padding:4px 0;">Antar ke</td><td style="color:#0f172a;font-weight:600;">${order.dropoff}</td></tr>` : ''}
      </table>
    </div>

    <!-- Rincian biaya -->
    <p style="color:#64748b;font-size:10px;font-weight:700;letter-spacing:1px;margin:0 0 10px;">RINCIAN BIAYA</p>
    <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:4px;">
      <thead>
        <tr style="background:#1e40af;">
          <th style="color:white;font-size:11px;padding:10px 12px;text-align:left;border-radius:8px 0 0 0;">Deskripsi</th>
          <th style="color:white;font-size:11px;padding:10px 12px;text-align:right;border-radius:0 8px 0 0;">Jumlah</th>
        </tr>
      </thead>
      <tbody>
        <tr style="background:#f8fafc;">
          <td style="padding:10px 12px;color:#0f172a;">Tiket perjalanan ${order.route} (${order.passengers} penumpang)</td>
          <td style="padding:10px 12px;color:#0f172a;font-weight:600;text-align:right;">${formatRp(order.harga * order.passengers)}</td>
        </tr>
        <tr>
          <td style="padding:10px 12px;color:#64748b;font-size:12px;">Kode unik pembayaran</td>
          <td style="padding:10px 12px;color:#64748b;font-size:12px;text-align:right;">+ ${formatRp(order.kodeUnik)}</td>
        </tr>
      </tbody>
    </table>

    <!-- Total -->
    <div style="background:#1e40af;border-radius:10px;padding:16px 20px;display:flex;justify-content:space-between;align-items:center;margin-bottom:20px;">
      <span style="color:rgba(255,255,255,0.8);font-size:12px;font-weight:700;">TOTAL PEMBAYARAN</span>
      <span style="color:white;font-size:22px;font-weight:800;">${formatRp(order.total)}</span>
    </div>

    <!-- Status lunas -->
    ${order.status === 'success' ? `
    <div style="background:#f0fdf4;border:1px solid #86efac;border-radius:10px;padding:14px;text-align:center;margin-bottom:20px;">
      <p style="color:#16a34a;font-size:14px;font-weight:700;margin:0;">&#10003; LUNAS — Pembayaran telah dikonfirmasi</p>
      ${order.confirmedAt ? `<p style="color:#4ade80;font-size:11px;margin:4px 0 0;">Dikonfirmasi: ${new Date(order.confirmedAt).toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>` : ''}
    </div>` : ''}

    <!-- Catatan -->
    <div style="background:#f8fafc;border-radius:10px;padding:14px;margin-bottom:20px;">
      <p style="color:#64748b;font-size:11px;font-weight:700;margin:0 0 6px;">Catatan:</p>
      <ul style="color:#94a3b8;font-size:11px;margin:0;padding-left:16px;line-height:1.8;">
        <li>Invoice ini adalah bukti resmi pembayaran Travel Bengkulu</li>
        <li>Simpan invoice ini sebagai referensi jika ada pertanyaan</li>
        <li>Invoice PDF terlampir di email ini &#128206;</li>
      </ul>
    </div>

    <div style="text-align:center;">
      <a href="https://wa.me/6285268645461" style="display:inline-block;background:#22c55e;color:white;font-size:13px;font-weight:700;padding:12px 24px;border-radius:10px;text-decoration:none;">
        WhatsApp: 0852-6864-5461
      </a>
      <p style="color:#94a3b8;font-size:11px;margin:10px 0 0;">cs@bengkulutravel.com &middot; bengkulutravel.com</p>
    </div>
  </div>

  <div style="background:#f8fafc;border:1px solid #e2e8f0;border-top:none;border-radius:0 0 16px 16px;padding:16px;text-align:center;">
    <p style="color:#94a3b8;font-size:11px;margin:0;">&copy; ${new Date().getFullYear()} Travel Bengkulu &mdash; Semua hak dilindungi</p>
  </div>

</div>
</body>
</html>`;
}
