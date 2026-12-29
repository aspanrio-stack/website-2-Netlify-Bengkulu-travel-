export const dynamic = 'force-dynamic';
export const GET = () => Response.json({
  ok: ['INTERNAL_API_KEY', 'INTERNAL_HMAC_SECRET', 'RESEND_API_KEY'].every(k => !!process.env[k]),
});
