// /api/auth — Authentication
// POST   → Login: validates credentials, sets HttpOnly cookie
// DELETE → Logout: clears the auth cookie
// GET    → Check session (used by client to verify auth state)
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import {
  verifyPassword,
  verifyNothing,
  startSession,
  getCurrentUser,
  clearSessionCookie,
} from '@/lib/auth';
import { verifyTOTP } from '@/lib/totp';
import { isKnownPassword } from '@/lib/password-policy';
import { hit, clearHits, clientAddress } from '@/lib/rate-limit';

const WINDOW_MS = 15 * 60 * 1000;
const MAX_PER_ADDRESS = 8;
// Holds even if an attacker invents a new address for every request.
const MAX_PER_ACCOUNT = 50;

export async function POST(req: NextRequest) {
  try {
    const { email, password, totpCode } = await req.json();

    if (!email || !password || typeof email !== 'string' || typeof password !== 'string') {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
    }

    const account = email.trim().toLowerCase();
    const addressKey = `login:${clientAddress(req)}:${account}`;
    const accountKey = `login:${account}`;
    const wait = hit(addressKey, MAX_PER_ADDRESS, WINDOW_MS) || hit(accountKey, MAX_PER_ACCOUNT, WINDOW_MS);
    if (wait) {
      return NextResponse.json(
        { error: `Too many attempts. Try again in ${Math.ceil(wait / 60)} minutes.` },
        { status: 429, headers: { 'Retry-After': String(wait) } },
      );
    }

    const user = await prisma.user.findUnique({ where: { email } });
    const valid = user
      ? await verifyPassword(password, user.password, user.id)
      : await verifyNothing(password);
    if (!user || !valid) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    // The password alone is not enough once 2FA is on.
    if (user.twoFactorEnabled) {
      if (!totpCode) {
        return NextResponse.json({ error: 'Enter your 6-digit code', twoFactorRequired: true }, { status: 401 });
      }
      if (!user.twoFactorSecret || !verifyTOTP(user.twoFactorSecret, String(totpCode))) {
        return NextResponse.json({ error: 'Invalid code', twoFactorRequired: true }, { status: 401 });
      }
    }

    clearHits(addressKey);
    clearHits(accountKey);

    const res = NextResponse.json({
      success: true,
      user: { id: user.id, email: user.email, name: user.name, role: user.role },
      // The login page sends the user to change it.
      knownPassword: isKnownPassword(password),
    });

    // Signed session token — checked by middleware/route guards to protect
    // /admin/* pages and every mutating API route.
    await startSession(req, res, user.id);

    return res;
  } catch (err: unknown) {
    console.error('Login failed:', err);
    return NextResponse.json({ error: 'Server error — see the server log' }, { status: 500 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ success: true });
  clearSessionCookie(res);
  return res;
}

export async function GET(req: NextRequest) {
  const user = await getCurrentUser(req).catch(() => null);
  if (!user) return NextResponse.json({ authenticated: false }, { status: 401 });
  const { id, email, name, role } = user;
  return NextResponse.json({ authenticated: true, user: { id, email, name, role } });
}
