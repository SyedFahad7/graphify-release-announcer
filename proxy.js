import { NextResponse } from 'next/server';
import { isStudioAuthorized, unauthorizedResponse } from './lib/studio-auth';

// These routes verify their own secrets (GitHub HMAC and CRON_SECRET).
const SELF_AUTHED = ['/api/releases/hook', '/api/releases/poll'];

export function proxy(request) {
  const { pathname } = request.nextUrl;
  if (SELF_AUTHED.includes(pathname)) return NextResponse.next();
  if (!isStudioAuthorized(request)) return unauthorizedResponse();
  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
