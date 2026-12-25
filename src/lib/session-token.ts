// Edge-runtime-safe session token signing/verification (jose only — no Prisma,
// no bcrypt). Split out from src/lib/auth.ts so src/proxy.ts (Next.js
// middleware, runs on the edge runtime) can verify the cookie's signature
// without pulling in Node-only dependencies.
import { SignJWT, jwtVerify } from 'jose';

export const COOKIE_NAME = 'brix_auth';
export const COOKIE_MAX_AGE = 60 * 60 * 24 * 7; // 7 days

interface SessionPayload {
  userId: string;
  /** Fingerprint of the password hash at login — see sessionStamp() in auth.ts. */
  stamp: string;
}

const MIN_SECRET_LENGTH = 32;

function getSecretKey(): Uint8Array {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    throw new Error(
      'SESSION_SECRET environment variable is not set. Generate one with: openssl rand -hex 32'
    );
  }
  // A short or copied-from-the-docs secret lets anyone forge an admin session.
  if (secret.length < MIN_SECRET_LENGTH) {
    throw new Error(
      `SESSION_SECRET must be at least ${MIN_SECRET_LENGTH} characters. Generate one with: openssl rand -hex 32`
    );
  }
  return new TextEncoder().encode(secret);
}

export async function signSessionToken(userId: string, stamp: string): Promise<string> {
  return new SignJWT({ userId, stamp } satisfies SessionPayload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${COOKIE_MAX_AGE}s`)
    .sign(getSecretKey());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey(), { algorithms: ['HS256'] });
    if (typeof payload.userId !== 'string' || typeof payload.stamp !== 'string') return null;
    return { userId: payload.userId, stamp: payload.stamp };
  } catch {
    return null;
  }
}
