import { NextResponse } from 'next/server';
import {
  isStudioAuthorized,
  isSameOrigin,
  unauthorizedResponse,
  forbiddenResponse,
} from './lib/studio-auth';

// These routes verify their own secrets (GitHub HMAC and CRON_SECRET).
const SELF_AUTHED = new Set(['/api/releases/hook', '/api/releases/poll']);
// Login page and endpoint are public (the endpoint checks origin and rate-limits itself).
const PUBLIC = new Set(['/login', '/api/login', '/api/logout']);

export async function proxy(request) {
  const { pathname } = request.nextUrl;
  if (SELF_AUTHED.has(pathname)) return NextResponse.next();
  if (!isSameOrigin(request)) return forbiddenResponse();
  if (PUBLIC.has(pathname)) return NextResponse.next();
  if (await isStudioAuthorized(request)) return NextResponse.next();
  if (pathname.startsWith('/api/')) return unauthorizedResponse();
  const url = request.nextUrl.clone();
  url.pathname = '/login';
  url.search = '';
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
