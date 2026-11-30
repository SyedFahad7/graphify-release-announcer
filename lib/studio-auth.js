// Session auth for the studio UI and its API routes.
//
// - STUDIO_PASSWORD (server env var) is the only credential. Nothing secret ships to the browser.
// - Login sets an httpOnly, Secure, SameSite=Strict cookie holding "<expiry>.<HMAC>".
//   The HMAC key is derived from STUDIO_PASSWORD, so changing the password logs everyone out.
// - If STUDIO_PASSWORD is unset, every request is refused (fail closed).
// - /api/releases/hook and /api/releases/poll check their own secrets (GitHub HMAC, CRON_SECRET).
// Uses Web Crypto so it runs in the proxy and in route handlers.

const COOKIE = 'studio_session';
const SESSION_SECONDS = 12 * 60 * 60;
const enc = new TextEncoder();

function toHex(buf) {
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
}

function safeEqual(a, b) {
  const x = String(a);
  const y = String(b);
  let diff = x.length ^ y.length;
  const n = Math.max(x.length, y.length);
  for (let i = 0; i < n; i++) diff |= (x.charCodeAt(i) || 0) ^ (y.charCodeAt(i) || 0);
  return diff === 0;
}

async function hmacHex(keyMaterial, message) {
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(keyMaterial),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  return toHex(await crypto.subtle.sign('HMAC', key, enc.encode(message)));
}

function password() {
  return process.env.STUDIO_PASSWORD || '';
}

// Compare HMACs of both values so the comparison time does not depend on the password.
async function checkPassword(candidate) {
  const pw = password();
  if (!pw || typeof candidate !== 'string' || !candidate) return false;
  const [a, b] = await Promise.all([
    hmacHex('studio-login-compare', candidate),
    hmacHex('studio-login-compare', pw),
  ]);
  return safeEqual(a, b);
}

async function createSessionValue() {
  const exp = Math.floor(Date.now() / 1000) + SESSION_SECONDS;
  const sig = await hmacHex(`studio-session:${password()}`, String(exp));
  return `${exp}.${sig}`;
}

async function verifySessionValue(value) {
  const pw = password();
  if (!pw || !value) return false;
  const [expStr, sig] = String(value).split('.');
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || !sig) return false;
  if (exp < Math.floor(Date.now() / 1000)) return false;
  const expected = await hmacHex(`studio-session:${pw}`, expStr);
  return safeEqual(sig, expected);
}

function readCookie(request, name) {
  const header = request.headers.get('cookie') || '';
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    if (part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return '';
}

async function isStudioAuthorized(request) {
  return verifySessionValue(readCookie(request, COOKIE));
}

// CSRF: state-changing requests must come from our own origin.
function isSameOrigin(request) {
  const method = request.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return true;
  const origin = request.headers.get('origin');
  if (!origin) return false;
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host');
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

function sessionCookie(value) {
  return `${COOKIE}=${encodeURIComponent(value)}; Path=/; Max-Age=${SESSION_SECONDS}; HttpOnly; Secure; SameSite=Strict`;
}

function clearedCookie() {
  return `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict`;
}

function unauthorizedResponse() {
  return Response.json({ error: 'Unauthorized' }, { status: 401 });
}

function forbiddenResponse() {
  return Response.json({ error: 'Cross-origin request refused' }, { status: 403 });
}

module.exports = {
  COOKIE,
  checkPassword,
  createSessionValue,
  verifySessionValue,
  isStudioAuthorized,
  isSameOrigin,
  sessionCookie,
  clearedCookie,
  unauthorizedResponse,
  forbiddenResponse,
};
