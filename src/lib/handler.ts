import { verifyRequest } from './auth';
import { parsePayload } from './schema';
import { generateTicketPDF, sanitize } from './ticket-pdf';
import { generateInvoicePDF } from './invoice-pdf';
import { generateTicketEmailHTML, generateInvoiceHTML } from './email-templates';
import type { DocType, Order } from './types';

const MAX_BODY = 16_384;

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const escapeOrder = (o: Order) =>
  Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'string' ? escapeHtml(v) : v])) as unknown as Order;

export async function handle(req: Request, docType: DocType): Promise<Response> {
  const fail = (status: number, error: string, extra: object = {}) =>
    Response.json({ ok: false, docType, error, ...extra }, { status });

  const body = await req.text();
  if (body.length > MAX_BODY) return fail(413, 'payload_too_large');
  const authError = verifyRequest(req.headers, 'POST', new URL(req.url).pathname, body);
  if (authError) return fail(authError === 'server_not_configured' ? 500 : 401, authError);

  let json: unknown;
  try { json = JSON.parse(body); } catch { return fail(400, 'invalid_json'); }
  const p = parsePayload(json, docType);
  if (typeof p === 'string') return fail(422, `invalid_field:${p}`);

  const base = { docType, orderId: p.orderId, verificationCode: p.ticket?.token ?? null };
  try {
    const pdf = docType === 'ticket' ? await generateTicketPDF(p.order, p.ticket) : await generateInvoicePDF(p.order);
    const filename = `${docType === 'ticket' ? 'Tiket' : 'Invoice'}-${p.orderId}.pdf`;
    const content = pdf.toString('base64');

    if (p.delivery === 'return')
      return Response.json({ ok: true, ...base, sentTo: null, messageId: null, filename, pdfBase64: content });

    const key = process.env.RESEND_API_KEY;
    if (!key) return fail(500, 'server_not_configured', base);
    const safe = escapeOrder(p.order);
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': p.idempotencyKey, // dedup 24 jam di sisi Resend, pengganti Redis
      },
      body: JSON.stringify({
        from: `Travel Bengkulu <${process.env.EMAIL_FROM || 'noreply@bengkulutravel.com'}>`,
        to: [p.order.email],
        subject: docType === 'ticket'
          ? `Tiket Perjalanan ${sanitize(p.order.route)} - ${p.orderId}`
          : `Invoice Perjalanan ${sanitize(p.order.route)} - INV-${p.orderId}`,
        html: docType === 'ticket' ? generateTicketEmailHTML(safe) : generateInvoiceHTML(safe),
        attachments: [{ filename, content }],
      }),
      signal: AbortSignal.timeout(15_000),
    });
    const data = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
    if (!res.ok || !data.id) {
      console.error('[PDF-SERVICE] Resend', res.status, data.message);
      return fail(502, `resend_${res.status}: ${data.message || 'error'}`, base);
    }
    return Response.json({ ok: true, ...base, sentTo: p.order.email, messageId: data.id });
  } catch (e) {
    console.error('[PDF-SERVICE]', p.orderId, e);
    return fail(500, 'render_or_send_failed', base);
  }
}
