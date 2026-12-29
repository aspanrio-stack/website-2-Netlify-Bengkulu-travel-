import type { DocType, Order, Ticket } from './types';

export interface Payload {
  orderId: string; docType: DocType; idempotencyKey: string;
  delivery: 'email' | 'return';
  order: Order; ticket: Ticket | null;
}

const str = (v: unknown, max = 300): v is string => typeof v === 'string' && v.length > 0 && v.length <= max;
const optStr = (v: unknown) => v === undefined || v === null || (typeof v === 'string' && v.length <= 300);
const money = (v: unknown) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v < 1e10;
const date = (v: unknown) => str(v, 40) && !Number.isNaN(Date.parse(v));
const EMAIL_RE = /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/;
const SITE = () => (process.env.SITE_URL || 'https://bengkulutravel.com').replace(/\/$/, '');

/** Kembalikan Payload atau nama field yang salah. */
export function parsePayload(raw: unknown, docType: DocType): Payload | string {
  const b = raw as Record<string, any>;
  if (!b || typeof b !== 'object') return 'body';
  const o = b.order;
  if (!str(b.orderId, 64) || !/^[A-Za-z0-9_-]+$/.test(b.orderId)) return 'orderId';
  if (b.docType !== docType) return 'docType';
  if (!str(b.idempotencyKey, 200) || !/^[\x21-\x7e]+$/.test(b.idempotencyKey)) return 'idempotencyKey';
  if (b.delivery !== 'email' && b.delivery !== 'return') return 'delivery';
  if (!o || o.id !== b.orderId) return 'order.id';
  for (const k of ['name', 'phone', 'route', 'date', 'pickup']) if (!str(o[k])) return `order.${k}`;
  for (const k of ['dropoff', 'departureTime']) if (!optStr(o[k])) return `order.${k}`;
  for (const k of ['harga', 'kodeUnik', 'total']) if (!money(o[k])) return `order.${k}`;
  if (!Number.isInteger(o.passengers) || o.passengers < 1 || o.passengers > 60) return 'order.passengers';
  if (!['pending', 'success', 'cancelled'].includes(o.status)) return 'order.status';
  if (!['qris', 'tunai'].includes(o.paymentMethod)) return 'order.paymentMethod';
  if (!date(o.createdAt) || (o.confirmedAt && !date(o.confirmedAt))) return 'order.createdAt';
  if (b.delivery === 'email' && !(str(o.email, 200) && EMAIL_RE.test(o.email))) return 'order.email';

  let ticket: Ticket | null = null;
  if (b.ticket) {
    const t = b.ticket;
    if (!str(t.token, 64) || !str(t.verifyUrl) || !t.verifyUrl.startsWith(`${SITE()}/verify?token=`) || !date(t.expiresAt))
      return 'ticket';
    ticket = { token: t.token, verifyUrl: t.verifyUrl, expiresAt: new Date(t.expiresAt) };
  }
  return { orderId: b.orderId, docType, idempotencyKey: b.idempotencyKey, delivery: b.delivery, order: o, ticket };
}
