// Basic auth for the studio UI and its API routes.
// STUDIO_PASSWORD must be set. If it is missing, every request is refused (fail closed).
// The webhook (/api/releases/hook) and cron (/api/releases/poll) routes check their own secrets.

function safeEqual(a, b) {
  const x = String(a);
  const y = String(b);
  let diff = x.length ^ y.length;
  const n = Math.max(x.length, y.length);
  for (let i = 0; i < n; i++) {
    diff |= (x.charCodeAt(i) || 0) ^ (y.charCodeAt(i) || 0);
  }
  return diff === 0;
}

function isStudioAuthorized(request) {
  const password = process.env.STUDIO_PASSWORD || '';
  if (!password) return false;
  const header = request.headers.get('authorization') || '';
  if (!header.startsWith('Basic ')) return false;
  let decoded = '';
  try {
    decoded = atob(header.slice(6).trim());
  } catch {
    return false;
  }
  const idx = decoded.indexOf(':');
  const pass = idx >= 0 ? decoded.slice(idx + 1) : '';
  return safeEqual(pass, password);
}

function unauthorizedResponse() {
  return new Response('Authentication required', {
    status: 401,
    headers: { 'WWW-Authenticate': 'Basic realm="Graphify Studio", charset="UTF-8"' },
  });
}

module.exports = { isStudioAuthorized, unauthorizedResponse };
