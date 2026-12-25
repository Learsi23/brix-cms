import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/db', () => ({
  prisma: {
    user: { findUnique: vi.fn(), update: vi.fn() },
  },
}));

import { POST, DELETE, GET } from '@/app/api/auth/route';
import { verifySessionToken } from '@/lib/session-token';
import { prisma } from '@/lib/db';
import { generateBase32Secret, generateTOTP } from '@/lib/totp';
import { resetRateLimits } from '@/lib/rate-limit';
import { makeRequest, makeAuthedRequest } from '../helpers';

const mockUser = {
  id: 'user-1',
  email: 'admin@example.com',
  password: 'secret123', // legacy plaintext row — verifyPassword falls back + rehashes on match
  name: 'Admin',
  role: 'admin',
};

// ── POST /api/auth — login ────────────────────────────────────────────────────
describe('POST /api/auth', () => {
  beforeEach(() => { vi.clearAllMocks(); resetRateLimits(); });

  const login = (body: Record<string, unknown>, url = 'http://localhost/api/auth') =>
    POST(makeRequest(url, { method: 'POST', body: { email: mockUser.email, password: mockUser.password, ...body } }));

  it('with 2FA on, the password alone does not open a session', async () => {
    const secret = generateBase32Secret();
    vi.mocked(prisma.user.findUnique).mockResolvedValue({ ...mockUser, twoFactorEnabled: true, twoFactorSecret: secret } as never);

    const passwordOnly = await login({});
    expect(passwordOnly.status).toBe(401);
    expect((await passwordOnly.json()).twoFactorRequired).toBe(true);
    expect(passwordOnly.headers.get('set-cookie')).toBeNull();

    expect((await login({ totpCode: 'abcdef' })).status).toBe(401);

    const withCode = await login({ totpCode: generateTOTP(secret) });
    expect(withCode.status).toBe(200);
    expect(withCode.headers.get('set-cookie')).toContain('brix_auth=');
  });

  it('429 after repeated failures, even with the right password', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue(mockUser as never);
    for (let i = 0; i < 8; i++) expect((await login({ password: `wrong-${i}` })).status).toBe(401);
    const blocked = await login({});
    expect(blocked.status).toBe(429);
    expect(Number(blocked.headers.get('retry-after'))).toBeGreaterThan(0);
  });

  it('marks the cookie Secure on https only', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue(mockUser as never);
    expect((await login({}, 'https://site.test/api/auth')).headers.get('set-cookie')).toMatch(/; Secure/i);
    expect((await login({})).headers.get('set-cookie')).not.toMatch(/; Secure/i);
  });

  it('200 + sets a valid signed session cookie on valid credentials', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue(mockUser as never);
    vi.mocked(prisma.user.update).mockResolvedValue(mockUser as never); // plaintext-match rehash
    const req = makeRequest('http://localhost/api/auth', {
      method: 'POST',
      body: { email: 'admin@example.com', password: 'secret123' },
    });
    const res = await POST(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.user.email).toBe('admin@example.com');

    const setCookie = res.headers.get('set-cookie') ?? '';
    expect(setCookie).toContain('brix_auth=');
    const token = setCookie.match(/brix_auth=([^;]+)/)?.[1] ?? '';
    const session = await verifySessionToken(token);
    expect(session?.userId).toBe('user-1');
  });

  it('401 on wrong password', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue(mockUser as never);
    const req = makeRequest('http://localhost/api/auth', {
      method: 'POST',
      body: { email: 'admin@example.com', password: 'badpassword' },
    });
    expect((await POST(req)).status).toBe(401);
  });

  it('401 when user not found', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue(null);
    const req = makeRequest('http://localhost/api/auth', {
      method: 'POST',
      body: { email: 'nobody@example.com', password: 'secret123' },
    });
    expect((await POST(req)).status).toBe(401);
  });

  it('400 when email is missing', async () => {
    const req = makeRequest('http://localhost/api/auth', {
      method: 'POST',
      body: { password: 'secret123' },
    });
    expect((await POST(req)).status).toBe(400);
  });

  it('400 when password is missing', async () => {
    const req = makeRequest('http://localhost/api/auth', {
      method: 'POST',
      body: { email: 'admin@example.com' },
    });
    expect((await POST(req)).status).toBe(400);
  });
});

// ── DELETE /api/auth — logout ─────────────────────────────────────────────────
describe('DELETE /api/auth', () => {
  it('200 + clears brix_auth cookie (Max-Age=0)', async () => {
    const res = await DELETE();
    expect(res.status).toBe(200);
    expect((await res.json()).success).toBe(true);
    const setCookie = res.headers.get('set-cookie');
    expect(setCookie).toContain('brix_auth=');
    expect(setCookie).toContain('Max-Age=0');
  });
});

// ── GET /api/auth — session check ─────────────────────────────────────────────
describe('GET /api/auth', () => {
  beforeEach(() => vi.clearAllMocks());

  it('401 + authenticated:false when no cookie', async () => {
    const res = await GET(makeRequest('http://localhost/api/auth'));
    expect(res.status).toBe(401);
    expect((await res.json()).authenticated).toBe(false);
  });

  it('200 + authenticated:true for valid session', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue(mockUser as never);
    const req = await makeAuthedRequest('http://localhost/api/auth', 'user-1', { password: mockUser.password });
    const res = await GET(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.authenticated).toBe(true);
    expect(body.user.email).toBe('admin@example.com');
  });

  it('401 when the password changed after the session was opened', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue({ ...mockUser, password: 'a-newer-hash' } as never);
    const req = await makeAuthedRequest('http://localhost/api/auth', 'user-1', { password: mockUser.password });
    expect((await GET(req)).status).toBe(401);
  });

  it('401 when cookie exists but user was deleted', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue(null);
    const req = await makeAuthedRequest('http://localhost/api/auth', 'stale-id');
    expect((await GET(req)).status).toBe(401);
  });
});
