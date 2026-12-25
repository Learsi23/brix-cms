import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
// /login is not redirected here: this check cannot see that a password change
// ended the session, and sending such a visitor back to /admin would loop.
import { COOKIE_NAME, verifySessionToken } from '@/lib/session-token';

// Next.js 16+ proxy — replaces middleware.ts
// Protects /admin/* and handles login redirect. Verifies the session token's
// signature (not just that a cookie is present) so a forged/expired cookie
// can't be used to reach the admin panel.

export default async function proxy(request: NextRequest) {
  const token = request.cookies.get(COOKIE_NAME)?.value;
  const session = token ? await verifySessionToken(token) : null;
  const { pathname } = request.nextUrl;

  // Protect /admin/* — redirect to login if no valid session
  if (pathname.startsWith('/admin') && !session) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*'],
};
