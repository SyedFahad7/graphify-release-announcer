export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 120;

import { autoPublish } from '../../../../lib/auto-publish';

function authorized(request) {
  const secret = process.env.CRON_SECRET || '';
  if (!secret) return false;
  return request.headers.get('authorization') === `Bearer ${secret}`;
}

export async function GET(request) {
  if (!authorized(request)) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const result = await autoPublish();
    if (result.ok) console.log('release poll', result.action, result.tags || result.tag || '');
    else console.error('release poll did not post:', result.error);
    return Response.json(result, { status: result.ok ? 200 : 503 });
  } catch (err) {
    console.error('release poll failed:', err.message);
    return Response.json({ ok: false, error: err.message }, { status: 500 });
  }
}
