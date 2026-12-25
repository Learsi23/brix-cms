import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/db', () => ({
  prisma: {
    siteConfig: { create: vi.fn(), upsert: vi.fn(), findMany: vi.fn(), deleteMany: vi.fn() },
    user: { findUnique: vi.fn() },
  },
}));

import { POST } from '@/app/api/contact/route';
import { GET, DELETE } from '@/app/api/messages/route';
import { prisma } from '@/lib/db';
import { resetRateLimits } from '@/lib/rate-limit';
import { makeRequest, makeAuthedRequest } from '../helpers';

const member = { id: 'user-1', email: 'm@example.com', name: 'M', role: 'member', permissions: '["messages"]', password: 'stored-hash' };
const send = (body: unknown) => POST(makeRequest('http://localhost/api/contact', { method: 'POST', body }));

beforeEach(() => { vi.clearAllMocks(); resetRateLimits(); });

describe('POST /api/contact', () => {
  it('stores a newsletter sign-up, once per address', async () => {
    expect((await send({ type: 'newsletter', email: 'Ann@Example.com' })).status).toBe(200);
    expect((await send({ type: 'newsletter', email: 'ann@example.com' })).status).toBe(200);
    const [first, second] = vi.mocked(prisma.siteConfig.upsert).mock.calls.map(c => c[0]);
    expect(first.create.value).toContain('ann@example.com');
    expect(second.where.key).toBe(first.where.key);
  });

  it('stores a contact message', async () => {
    expect((await send({ name: 'Ann', email: 'ann@example.com', message: 'Hello' })).status).toBe(200);
    expect(vi.mocked(prisma.siteConfig.create).mock.calls[0][0].data.value).toContain('Hello');
  });

  it('400 for a bad address or a missing message', async () => {
    expect((await send({ type: 'newsletter', email: 'nope' })).status).toBe(400);
    expect((await send({ name: 'Ann', email: 'ann@example.com' })).status).toBe(400);
  });
});

describe('/api/messages', () => {
  const url = 'http://localhost/api/messages';

  it('401 without a session, 403 without the permission', async () => {
    expect((await GET(makeRequest(url))).status).toBe(401);
    vi.mocked(prisma.user.findUnique).mockResolvedValue({ ...member, permissions: '[]' } as never);
    expect((await GET(await makeAuthedRequest(url, member.id))).status).toBe(403);
  });

  it('lists newest first and survives a broken row', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue(member as never);
    vi.mocked(prisma.siteConfig.findMany).mockResolvedValue([
      { key: 'contact_1', value: 'not json' },
      { key: 'contact_2', value: JSON.stringify({ name: 'A', email: 'a@b.c', message: 'x', sentAt: '2026-01-01' }) },
      { key: 'newsletter_x', value: JSON.stringify({ email: 'n@b.c', sentAt: '2026-02-01' }) },
    ] as never);
    const { messages } = await (await GET(await makeAuthedRequest(url, member.id))).json();
    expect(messages.map((m: { key: string }) => m.key)).toEqual(['newsletter_x', 'contact_2', 'contact_1']);
  });

  it('refuses to delete other settings', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue(member as never);
    expect((await DELETE(await makeAuthedRequest(`${url}?key=gemini_api_key`, member.id, { method: 'DELETE' }))).status).toBe(400);
    expect(prisma.siteConfig.deleteMany).not.toHaveBeenCalled();
    expect((await DELETE(await makeAuthedRequest(`${url}?key=contact_1`, member.id, { method: 'DELETE' }))).status).toBe(200);
  });
});
