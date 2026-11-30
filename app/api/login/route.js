export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

import {
  checkPassword,
  createSessionValue,
  sessionCookie,
  isSameOrigin,
  forbiddenResponse,
} from '../../../lib/studio-auth';

// Best-effort lockout per IP: 5 failures in 15 minutes locks that IP for 15 minutes.
// Memory is per serverless instance, so this slows guessing rather than fully stopping it.
// The password is 32 random characters, which is what actually makes guessing hopeless.
const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILS = 5;
const fails = new Map();

function clientIp(request) {
  return (request.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
}

function locked(ip) {
  const entry = fails.get(ip);
  if (!entry) return false;
  if (Date.now() - entry.first > WINDOW_MS) {
    fails.delete(ip);
    return false;
  }
  return entry.count >= MAX_FAILS;
}

function recordFail(ip) {
  const entry = fails.get(ip);
  if (!entry || Date.now() - entry.first > WINDOW_MS) fails.set(ip, { first: Date.now(), count: 1 });
  else entry.count += 1;
}

export async function POST(request) {
  if (!isSameOrigin(request)) return forbiddenResponse();
  const ip = clientIp(request);
  if (locked(ip)) {
    return Response.json({ error: 'Too many attempts. Try again later.' }, { status: 429 });
  }

  let pw = '';
  const type = request.headers.get('content-type') || '';
  try {
    if (type.includes('application/json')) pw = (await request.json()).password;
    else pw = (await request.formData()).get('password');
  } catch {
    pw = '';
  }

  if (!(await checkPassword(typeof pw === 'string' ? pw : ''))) {
    recordFail(ip);
    await new Promise((r) => setTimeout(r, 400));
    return Response.json({ error: 'Wrong password' }, { status: 401 });
  }

  fails.delete(ip);
  return Response.json(
    { ok: true },
    { status: 200, headers: { 'Set-Cookie': sessionCookie(await createSessionValue()) } }
  );
}
