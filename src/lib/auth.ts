import { createHash, createHmac, timingSafeEqual } from 'crypto';

const WINDOW_SEC = 300;
const digest = (s: string) => createHash('sha256').update(s).digest();
const same = (a: string, b: string) => timingSafeEqual(digest(a), digest(b));

/** null = lolos; selain itu pesan error. Signature = HMAC(secret, `ts.METHOD.path.body`). */
export function verifyRequest(headers: Headers, method: string, path: string, body: string): string | null {
  const apiKey = process.env.INTERNAL_API_KEY;
  const secret = process.env.INTERNAL_HMAC_SECRET;
  if (!apiKey || !secret || secret.length < 32) return 'server_not_configured';
  if (!same(headers.get('x-api-key') || '', apiKey)) return 'invalid_api_key';
  const ts = headers.get('x-timestamp') || '';
  if (!/^\d+$/.test(ts) || Math.abs(Date.now() / 1000 - Number(ts)) > WINDOW_SEC) return 'stale_timestamp';
  const expected = createHmac('sha256', secret).update(`${ts}.${method}.${path}.${body}`).digest('hex');
  return same(headers.get('x-signature') || '', expected) ? null : 'invalid_signature';
}
