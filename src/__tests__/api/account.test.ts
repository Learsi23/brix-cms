import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/db', () => ({
  prisma: {
    user: {
      findUnique: vi.fn(),
      update:     vi.fn(),
    },
  },
}));

import { GET, PATCH } from '@/app/api/account/route';
import { prisma } from '@/lib/db';
import { makeRequest, makeAuthedRequest } from '../helpers';

const mockUser = {
  id: 'user-1',
  email: 'admin@example.com',
  password: 'currentpass',
  name: 'Admin',
  role: 'admin',
  permissions: '[]',
  twoFactorEnabled: false,
};

/**
 * requireAuth() looks the current user up by id (from the signed session
 * token) using the same `prisma.user.findUnique` the route handlers also use
 * for their own business logic (e.g. "is this email already taken?"). This
 * helper wires findUnique to answer both: id-based lookups resolve the
 * authenticated user, other lookups (e.g. by email) use `otherResult`.
 */
function mockAuthedLookup(otherResult: unknown = null) {
  vi.mocked(prisma.user.findUnique).mockImplementation(((args: { where: Record<string, unknown>; select?: Record<string, boolean> }) => {
    if (args.where.id !== mockUser.id) return Promise.resolve(otherResult);
    // Real Prisma applies `select` server-side (e.g. the route's own query
    // excludes `password`) — the mock must do the same or a test would see
    // fields the real query would never return.
    if (!args.select) return Promise.resolve(mockUser);
    const projected: Record<string, unknown> = {};
    for (const key of Object.keys(args.select)) {
      if (args.select[key]) projected[key] = (mockUser as Record<string, unknown>)[key];
    }
    return Promise.resolve(projected);
  }) as never);
}

// ── GET /api/account ──────────────────────────────────────────────────────────
describe('GET /api/account', () => {
  beforeEach(() => vi.clearAllMocks());

  it('401 when no auth cookie', async () => {
    expect((await GET(makeRequest('http://localhost/api/account'))).status).toBe(401);
  });

  it('returns user info when authenticated', async () => {
    mockAuthedLookup();
    const req = await makeAuthedRequest('http://localhost/api/account', mockUser.id, { password: mockUser.password });
    const res = await GET(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.email).toBe('admin@example.com');
    expect(body).not.toHaveProperty('password');
  });
});

// ── PATCH /api/account — change-email ────────────────────────────────────────
describe('PATCH /api/account — change-email', () => {
  beforeEach(() => vi.clearAllMocks());

  it('200 + updates email when not taken', async () => {
    mockAuthedLookup(null); // new email not in use
    vi.mocked(prisma.user.update).mockResolvedValue({ ...mockUser, email: 'new@example.com' } as never);
    const req = await makeAuthedRequest('http://localhost/api/account', mockUser.id, { password: mockUser.password,
      method: 'PATCH',
      body: { action: 'change-email', newEmail: 'new@example.com' },
    });
    const res = await PATCH(req);
    expect(res.status).toBe(200);
    expect((await res.json()).success).toBe(true);
  });

  it('409 when email is already taken by another user', async () => {
    mockAuthedLookup({ id: 'user-2', email: 'taken@example.com' });
    const req = await makeAuthedRequest('http://localhost/api/account', mockUser.id, { password: mockUser.password,
      method: 'PATCH',
      body: { action: 'change-email', newEmail: 'taken@example.com' },
    });
    expect((await PATCH(req)).status).toBe(409);
  });

  it('400 when newEmail is missing', async () => {
    mockAuthedLookup();
    const req = await makeAuthedRequest('http://localhost/api/account', mockUser.id, { password: mockUser.password,
      method: 'PATCH',
      body: { action: 'change-email' },
    });
    expect((await PATCH(req)).status).toBe(400);
  });
});

// ── PATCH /api/account — change-password ─────────────────────────────────────
describe('PATCH /api/account — change-password', () => {
  beforeEach(() => vi.clearAllMocks());

  it('200 + changes password successfully', async () => {
    mockAuthedLookup();
    vi.mocked(prisma.user.update).mockResolvedValue({ ...mockUser, password: 'newpassword1' } as never);
    const req = await makeAuthedRequest('http://localhost/api/account', mockUser.id, { password: mockUser.password,
      method: 'PATCH',
      body: {
        action: 'change-password',
        currentPassword: 'currentpass',
        newPassword: 'newpassword1',
        confirmPassword: 'newpassword1',
      },
    });
    const res = await PATCH(req);
    expect(res.status).toBe(200);
    expect((await res.json()).success).toBe(true);
  });

  it('400 when passwords do not match', async () => {
    mockAuthedLookup();
    const req = await makeAuthedRequest('http://localhost/api/account', mockUser.id, { password: mockUser.password,
      method: 'PATCH',
      body: { action: 'change-password', currentPassword: 'currentpass', newPassword: 'abc12345', confirmPassword: 'abc67890' },
    });
    expect((await PATCH(req)).status).toBe(400);
  });

  it('400 when new password is too short (< 8 chars)', async () => {
    mockAuthedLookup();
    const req = await makeAuthedRequest('http://localhost/api/account', mockUser.id, { password: mockUser.password,
      method: 'PATCH',
      body: { action: 'change-password', currentPassword: 'currentpass', newPassword: 'short', confirmPassword: 'short' },
    });
    expect((await PATCH(req)).status).toBe(400);
  });

  it('401 when current password is wrong', async () => {
    mockAuthedLookup();
    const req = await makeAuthedRequest('http://localhost/api/account', mockUser.id, { password: mockUser.password,
      method: 'PATCH',
      body: { action: 'change-password', currentPassword: 'wrongpass', newPassword: 'newpassword1', confirmPassword: 'newpassword1' },
    });
    expect((await PATCH(req)).status).toBe(401);
  });
});

// ── PATCH /api/account — unknown action ───────────────────────────────────────
describe('PATCH /api/account — unknown action', () => {
  it('400 for unrecognized action', async () => {
    mockAuthedLookup();
    const req = await makeAuthedRequest('http://localhost/api/account', mockUser.id, { password: mockUser.password,
      method: 'PATCH',
      body: { action: 'delete-account' },
    });
    expect((await PATCH(req)).status).toBe(400);
  });
});
