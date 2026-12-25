// Shared test helpers
import { NextRequest } from 'next/server';
import { signSessionToken, COOKIE_NAME } from '@/lib/session-token';
import { sessionStamp } from '@/lib/auth';

/** Stored password of the mocked users; pass `password` when a test uses another. */
export const TEST_PASSWORD = 'stored-hash';

/** Creates a NextRequest with optional body, method and cookies */
export function makeRequest(
  url: string,
  opts?: {
    method?: string;
    body?: unknown;
    cookies?: Record<string, string>;
  }
): NextRequest {
  const headers: Record<string, string> = {};
  if (opts?.body !== undefined) headers['Content-Type'] = 'application/json';
  if (opts?.cookies) {
    headers['Cookie'] = Object.entries(opts.cookies)
      .map(([k, v]) => `${k}=${v}`)
      .join('; ');
  }
  return new NextRequest(url, {
    method: opts?.method ?? 'GET',
    body: opts?.body !== undefined ? JSON.stringify(opts.body) : undefined,
    headers,
  });
}

/**
 * Like makeRequest, but signs a real session token for `userId` and attaches it
 * as the brix_auth cookie — use this for any route that now calls
 * requireAuth/requirePermission/requireOwner. The test must still mock
 * `prisma.user.findUnique` to resolve `userId` to a user row (getCurrentUser
 * looks the user up after verifying the token).
 */
export async function makeAuthedRequest(
  url: string,
  userId: string,
  opts?: { method?: string; body?: unknown; cookies?: Record<string, string>; password?: string }
): Promise<NextRequest> {
  const token = await signSessionToken(userId, sessionStamp(opts?.password ?? TEST_PASSWORD));
  return makeRequest(url, { ...opts, cookies: { [COOKIE_NAME]: token, ...(opts?.cookies ?? {}) } });
}
