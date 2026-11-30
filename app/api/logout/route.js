export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

import { clearedCookie } from '../../../lib/studio-auth';

export async function POST() {
  return Response.json({ ok: true }, { headers: { 'Set-Cookie': clearedCookie() } });
}
