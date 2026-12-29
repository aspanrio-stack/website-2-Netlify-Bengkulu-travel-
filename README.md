# Website 2 — Render PDF + kirim email (stateless, tanpa Redis)

## Kontrak API
`POST /api/internal/pdf-ticket` dan `POST /api/internal/pdf-invoice`

Header: `x-api-key`, `x-timestamp` (detik Unix, toleransi ±300 dtk), `x-signature` =
`hex(HMAC_SHA256(secret, timestamp + ".POST." + path + "." + rawBody))`

```json
{
  "orderId": "BT-123", "docType": "ticket", "idempotencyKey": "ticket:BT-123", "delivery": "email",
  "order": { "id": "BT-123", "name": "Budi", "phone": "08123456789", "email": "budi@example.com",
    "route": "Curup → Bengkulu", "date": "2027-01-05", "departureTime": "08.00", "passengers": 1,
    "pickup": "Curup", "dropoff": "Bandara", "harga": 100000, "kodeUnik": 0, "total": 100000,
    "status": "success", "paymentMethod": "tunai", "createdAt": "2026-12-29T01:00:00Z" },
  "ticket": { "token": "…", "verifyUrl": "https://bengkulutravel.com/verify?token=…", "expiresAt": "2027-03-29T01:00:00Z" }
}
```
- `delivery: "return"` = tidak kirim email, PDF dikembalikan sebagai `pdfBase64` (cetak admin).
- `verificationCode` = `ticket.token`. Token diterbitkan Website 1 (Supabase); `ticket` boleh `null`.

Respons: `{ ok, docType, orderId, sentTo, messageId, verificationCode, error? }`

Error: 401 `invalid_api_key|stale_timestamp|invalid_signature`, 413, 422 `invalid_field:*`, 502 `resend_*`, 500.

Verifikasi ada di `src/lib/auth.ts`; contoh penandatanganan di `scripts/smoke.mjs`.

## Trade-off stateless
- Idempotency bergantung pada header `Idempotency-Key` Resend (berlaku 24 jam). Sesudah itu flag
  `ticketEmailSent` di Website 1 yang mencegah kirim ulang. Kunci sama + isi beda = ditolak (409).
- Request yang diputar ulang dalam 5 menit tetap lolos tanda tangan; email tidak dobel karena kunci di atas.
- Tidak ada rate limit aplikasi. Perlindungan: API key + HMAC; pasang rate limit di platform bila perlu.

## Deploy
1. **Vercel (uji):** Import repo, isi env dari `.env.example`, Deploy.
2. **Smoke test:** `BASE=https://<proyek>.vercel.app INTERNAL_API_KEY=… INTERNAL_HMAC_SECRET=… node scripts/smoke.mjs`
   (tambah `TO=emailmu` untuk kirim email sungguhan).
3. **Netlify:** Import repo (`netlify.toml` sudah ada), isi env sama, jalankan smoke test ke URL Netlify.
4. Ganti `PDF_SERVICE_URL` di Website 1, deploy ulang/simpan, lalu hapus proyek Vercel.

Catatan: paket Hobby Vercel hanya untuk non-komersial, jadi pakai sekadar untuk uji.
