// Shared admin-auth helpers: password hashing, signed session tokens, and
// route guards. Centralizes what used to be duplicated ad hoc in
// api/admins, api/account, api/account/2fa (getUserIdFromCookie /
// isCurrentUserOwner redefined per file) and fixes two real problems:
//   1. Passwords were compared with `===` — no hashing at all.
//   2. The session cookie held the raw, unsigned user id — anyone who
//      could set a cookie could impersonate any user id.
import { createHash } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/db';
import {
  COOKIE_NAME,
  COOKIE_MAX_AGE,
  signSessionToken,
  verifySessionToken,
} from '@/lib/session-token';

export { COOKIE_NAME, signSessionToken, verifySessionToken };

// ── Password hashing (bcrypt) ──────────────────────────────────────────────

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

/**
 * Verifies a password against a stored value. Bcrypt hashes always start with
 * "$2"; anything else is a legacy plaintext row from before this fix. Legacy
 * rows fall back to a direct comparison and, on a successful match, are
 * transparently rehashed in place — no forced password reset for existing
 * users.
 */
export async function verifyPassword(password: string, stored: string, userId?: string): Promise<boolean> {
  if (typeof password !== 'string') return false;
  if (stored.startsWith('$2')) {
    return bcrypt.compare(password, stored);
  }
  const matches = password === stored;
  if (matches && userId) {
    const rehashed = await hashPassword(password);
    await prisma.user.update({ where: { id: userId }, data: { password: rehashed } });
  }
  return matches;
}

// Compared against when the email is unknown, so that "no such user" takes as
// long as "wrong password" and cannot be told apart by timing.
const DUMMY_HASH = bcrypt.hashSync('no-such-user', 10);

export async function verifyNothing(password: string): Promise<false> {
  await bcrypt.compare(String(password), DUMMY_HASH);
  return false;
}

// ── Session cookie helpers ──────────────────────────────────────────────────

/**
 * Short fingerprint of the stored password hash. It is signed into the session
 * token and compared on every request, so changing the password immediately
 * ends every session opened with the old one.
 */
export function sessionStamp(storedPassword: string): string {
  return createHash('sha256').update(storedPassword).digest('hex').slice(0, 16);
}

/** Signs in `userId`: reads the current password hash and sets the cookie. */
export async function startSession(req: NextRequest, res: NextResponse, userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { password: true } });
  if (!user) throw new Error('User not found');
  setSessionCookie(req, res, await signSessionToken(userId, sessionStamp(user.password)));
}

function isHttps(req: NextRequest): boolean {
  const proto = req.headers.get('x-forwarded-proto')?.split(',')[0].trim();
  return (proto ?? req.nextUrl.protocol.replace(':', '')) === 'https';
}

export function setSessionCookie(req: NextRequest, res: NextResponse, token: string) {
  res.cookies.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: isHttps(req),
    sameSite: 'lax',
    maxAge: COOKIE_MAX_AGE,
    path: '/',
  });
}

export function clearSessionCookie(res: NextResponse) {
  res.cookies.set(COOKIE_NAME, '', { maxAge: 0, path: '/' });
}

// ── Current-user + route guards ────────────────────────────────────────────

export interface CurrentUser {
  id: string;
  email: string;
  name: string | null;
  role: string;
  permissions: string[];
}

export async function getCurrentUser(req: NextRequest): Promise<CurrentUser | null> {
  return getUserFromToken(req.cookies.get(COOKIE_NAME)?.value);
}

/** Same check for server components, which read the cookie with `cookies()`. */
export async function getUserFromToken(token: string | undefined): Promise<CurrentUser | null> {
  if (!token) return null;

  const session = await verifySessionToken(token);
  if (!session) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, email: true, name: true, role: true, permissions: true, password: true },
  });
  if (!user || sessionStamp(user.password) !== session.stamp) return null;

  let permissions: string[] = [];
  try {
    const parsed = JSON.parse(user.permissions);
    if (Array.isArray(parsed)) permissions = parsed;
  } catch { /* malformed — treat as no extra permissions */ }

  return { id: user.id, email: user.email, name: user.name, role: user.role, permissions };
}

export function isOwner(user: CurrentUser): boolean {
  return user.role === 'owner';
}

/** Reproduces the pre-existing semantics: owner/admin roles bypass the permission list entirely. */
export function hasPermission(user: CurrentUser, permission: string): boolean {
  if (user.role === 'owner' || user.role === 'admin') return true;
  return user.permissions.includes(permission);
}

/** Returns the current user, or a 401 response to return directly from the route handler. */
export async function requireAuth(req: NextRequest): Promise<CurrentUser | NextResponse> {
  const user = await getCurrentUser(req);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  return user;
}

/** Returns the current user if they hold `permission` (or are owner/admin), else a 401/403 response. */
export async function requirePermission(req: NextRequest, permission: string): Promise<CurrentUser | NextResponse> {
  const user = await getCurrentUser(req);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!hasPermission(user, permission)) {
    return NextResponse.json({ error: `Missing permission: ${permission}` }, { status: 403 });
  }
  return user;
}

/** Returns the current user if they are the owner, else a 401/403 response. */
export async function requireOwner(req: NextRequest): Promise<CurrentUser | NextResponse> {
  const user = await getCurrentUser(req);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!isOwner(user)) {
    return NextResponse.json({ error: 'Only the owner can perform this action' }, { status: 403 });
  }
  return user;
}
