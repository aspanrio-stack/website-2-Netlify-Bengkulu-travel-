// Pakai: BASE=https://xxx.vercel.app INTERNAL_API_KEY=.. INTERNAL_HMAC_SECRET=.. [TO=kamu@mail.com] node scripts/smoke.mjs
import { createHmac } from 'node:crypto';
import { writeFileSync } from 'node:fs';
const { BASE = 'http://localhost:3000', INTERNAL_API_KEY: key, INTERNAL_HMAC_SECRET: secret, TO } = process.env;
for (const docType of ['ticket', 'invoice']) {
  const path = `/api/internal/pdf-${docType}`;
  const id = 'SMOKE-' + Date.now();
  const body = JSON.stringify({
    orderId: id, docType, idempotencyKey: `${docType}:${id}`, delivery: TO ? 'email' : 'return',
    order: { id, name: 'Tes', phone: '0800000000', email: TO, route: 'Curup → Bengkulu', date: '2027-01-05',
      passengers: 2, pickup: 'Curup', harga: 100000, kodeUnik: 0, total: 200000, status: 'success',
      paymentMethod: 'tunai', createdAt: new Date().toISOString() },
    ticket: null,
  });
  const ts = String(Math.floor(Date.now() / 1000));
  const sig = createHmac('sha256', secret).update(`${ts}.POST.${path}.${body}`).digest('hex');
  for (const [label, signature] of [['valid', sig], ['palsu', 'x']]) {
    const res = await fetch(BASE + path, { method: 'POST', body,
      headers: { 'x-api-key': key, 'x-timestamp': ts, 'x-signature': signature } });
    const { pdfBase64, ...json } = await res.json();
    if (pdfBase64) writeFileSync(`smoke-${docType}.pdf`, Buffer.from(pdfBase64, 'base64'));
    console.log(docType, label, res.status, json);
  }
}
