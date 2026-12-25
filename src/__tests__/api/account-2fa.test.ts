import { describe, it, expect, vi, beforeEach } from 'vitest';
import { generateBase32Secret, generateTOTP } from '@/lib/totp';

vi.mock('@/lib/db', () => ({
  prisma: {
    user: {
      findUnique: vi.fn(),
      update:     vi.fn(),
    },
  },
}));

import { POST } from '@/app/api/account/2fa/route';
import { prisma } from '@/lib/db';
import { makeRequest, makeAuthedRequest } from '../helpers';

const baseUser = {
  id: 'user-1',
  email: 'admin@example.com',
  password: 'correctpass',
  role: 'member',
  permissions: '[]',
  twoFactorEnabled: false,
  twoFactorSecret: null as string | null,
};

describe('POST /api/account/2fa', () => {
  beforeEach(() => vi.clearAllMocks());

  // ── Unauthenticated ─────────────────────────────────────────────────────────
  it('401 when no auth cookie', async () => {
    const req = makeRequest('http://localhost/api/account/2fa', {
      method: 'POST',
      body: { action: 'setup' },
    });
    expect((await POST(req)).status).toBe(401);
  });

  // ── Setup ───────────────────────────────────────────────────────────────────
  it('setup — returns 20-char secret and QR URL', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue(baseUser as never);
    vi.mocked(prisma.user.update).mockResolvedValue(baseUser as never);
    const req = await makeAuthedRequest('http://localhost/api/account/2fa', baseUser.id, { password: baseUser.password,
      method: 'POST',
      body: { action: 'setup' },
    });
    const res = await POST(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.secret).toHaveLength(20);
    // Drawn locally: the secret must not be sent to a QR website.
    expect(body.qrUrl).toMatch(/^data:image\/png;base64,/);
  });

  it('setup — 400 while 2FA is on (would replace the second factor without the password)', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue({ ...baseUser, twoFactorEnabled: true } as never);
    const req = await makeAuthedRequest('http://localhost/api/account/2fa', baseUser.id, {
      password: baseUser.password, method: 'POST', body: { action: 'setup' },
    });
    expect((await POST(req)).status).toBe(400);
    expect(prisma.user.update).not.toHaveBeenCalled();
  });

  // ── Enable ──────────────────────────────────────────────────────────────────
  it('enable — 400 on invalid TOTP code', async () => {
    const secret = generateBase32Secret();
    vi.mocked(prisma.user.findUnique).mockResolvedValue({ ...baseUser, twoFactorSecret: secret } as never);
    const realCode = generateTOTP(secret);
    const wrongCode = realCode === '999999' ? '000000' : '999999';
    const req = await makeAuthedRequest('http://localhost/api/account/2fa', baseUser.id, { password: baseUser.password,
      method: 'POST',
      body: { action: 'enable', totpCode: wrongCode },
    });
    expect((await POST(req)).status).toBe(400);
  });

  it('enable — 200 on correct TOTP code', async () => {
    const secret = generateBase32Secret();
    vi.mocked(prisma.user.findUnique).mockResolvedValue({ ...baseUser, twoFactorSecret: secret } as never);
    vi.mocked(prisma.user.update).mockResolvedValue({ ...baseUser, twoFactorEnabled: true } as never);
    const validCode = generateTOTP(secret); // uses lib directly to get real code
    const req = await makeAuthedRequest('http://localhost/api/account/2fa', baseUser.id, { password: baseUser.password,
      method: 'POST',
      body: { action: 'enable', totpCode: validCode },
    });
    const res = await POST(req);
    expect(res.status).toBe(200);
    expect((await res.json()).success).toBe(true);
  });

  // ── Disable ─────────────────────────────────────────────────────────────────
  it('disable — 401 on wrong password', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue({ ...baseUser, twoFactorEnabled: true } as never);
    const req = await makeAuthedRequest('http://localhost/api/account/2fa', baseUser.id, { password: baseUser.password,
      method: 'POST',
      body: { action: 'disable', password: 'wrongpass' },
    });
    expect((await POST(req)).status).toBe(401);
  });

  it('disable — 200 on correct password', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue({ ...baseUser, twoFactorEnabled: true } as never);
    vi.mocked(prisma.user.update).mockResolvedValue({ ...baseUser, twoFactorEnabled: false, twoFactorSecret: null } as never);
    const req = await makeAuthedRequest('http://localhost/api/account/2fa', baseUser.id, { password: baseUser.password,
      method: 'POST',
      body: { action: 'disable', password: 'correctpass' },
    });
    const res = await POST(req);
    expect(res.status).toBe(200);
    expect((await res.json()).success).toBe(true);
  });
});
