import { handle } from '@/lib/handler';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;
export const POST = (req: Request) => handle(req, 'invoice');
