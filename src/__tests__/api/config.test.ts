import { describe, it, expect, vi, beforeEach } from 'vitest';

const authedUser = { id: 'user-1', email: 'admin@example.com', name: 'Admin', role: 'admin', permissions: '[]', password: 'stored-hash' };

vi.mock('@/lib/db', () => ({
  prisma: {
    siteConfig: {
      findUnique: vi.fn(),
      upsert:     vi.fn(),
    },
    user: {
      findUnique: vi.fn(),
    },
  },
}));

import { GET, POST } from '@/app/api/config/route';
import { prisma } from '@/lib/db';
import { makeRequest, makeAuthedRequest } from '../helpers';

const sampleConfig = { navbar: { backgroundColor: '#fff' }, footer: { backgroundColor: '#000' } };

describe('GET /api/config', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns parsed JSON config for the requested key', async () => {
    vi.mocked(prisma.siteConfig.findUnique).mockResolvedValue({
      id: '1', key: 'site', value: JSON.stringify(sampleConfig),
    } as never);
    const req = makeRequest('http://localhost/api/config?key=site');
    const res = await GET(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.key).toBe('site');
    expect(body.value.navbar.backgroundColor).toBe('#fff');
  });

  it.each(['gemini_api_key', 'ollama_url', 'contact_1700000000000'])('404 for private key %s, without reading it', async key => {
    const res = await GET(makeRequest(`http://localhost/api/config?key=${key}`));
    expect(res.status).toBe(404);
    expect(prisma.siteConfig.findUnique).not.toHaveBeenCalled();
  });

  it('returns null value when key is not found', async () => {
    vi.mocked(prisma.siteConfig.findUnique).mockResolvedValue(null);
    const req = makeRequest('http://localhost/api/config?key=theme');
    const body = await (await GET(req)).json();
    expect(body.value).toBeNull();
  });

  it('defaults to key=site when no query param provided', async () => {
    vi.mocked(prisma.siteConfig.findUnique).mockResolvedValue(null);
    const req = makeRequest('http://localhost/api/config');
    await GET(req);
    expect(prisma.siteConfig.findUnique).toHaveBeenCalledWith({ where: { key: 'site' } });
  });
});

describe('POST /api/config', () => {
  beforeEach(() => vi.clearAllMocks());

  it('401 when not authenticated', async () => {
    const req = makeRequest('http://localhost/api/config', {
      method: 'POST',
      body: { key: 'site', value: sampleConfig },
    });
    expect((await POST(req)).status).toBe(401);
  });

  it('403 for a member without the configuration permission', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue({ ...authedUser, role: 'member' } as never);
    const req = await makeAuthedRequest('http://localhost/api/config', authedUser.id, {
      method: 'POST', body: { key: 'site', value: sampleConfig },
    });
    expect((await POST(req)).status).toBe(403);
  });

  it('400 when writing a private key, even as admin', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue(authedUser as never);
    const req = await makeAuthedRequest('http://localhost/api/config', authedUser.id, {
      method: 'POST', body: { key: 'ollama_url', value: 'http://attacker.test' },
    });
    expect((await POST(req)).status).toBe(400);
    expect(prisma.siteConfig.upsert).not.toHaveBeenCalled();
  });

  it('upserts config and returns success', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue(authedUser as never);
    vi.mocked(prisma.siteConfig.upsert).mockResolvedValue({
      id: '1', key: 'site', value: JSON.stringify(sampleConfig),
    } as never);
    const req = await makeAuthedRequest('http://localhost/api/config', authedUser.id, {
      method: 'POST',
      body: { key: 'site', value: sampleConfig },
    });
    const res = await POST(req);
    expect(res.status).toBe(200);
    expect((await res.json()).success).toBe(true);
  });
});
