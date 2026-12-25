import { describe, it, expect, vi, beforeEach } from 'vitest';

const authedUser = { id: 'user-1', email: 'admin@example.com', name: 'Admin', role: 'admin', permissions: '[]', password: 'stored-hash' };

vi.mock('@/lib/db', () => ({
  prisma: {
    page: {
      findMany:   vi.fn(),
      findUnique: vi.fn(),
      create:     vi.fn(),
      update:     vi.fn(),
      delete:     vi.fn(),
      deleteMany: vi.fn(),
      aggregate:  vi.fn(),
    },
    block: {
      deleteMany: vi.fn(),
    },
    siteConfig: {
      findUnique: vi.fn(),
      update:     vi.fn(),
      create:     vi.fn(),
    },
    user: {
      findUnique: vi.fn(),
    },
  },
}));

import { GET as listPages, POST as createPage }                         from '@/app/api/pages/route';
import { GET as getPage, PATCH as updatePage, DELETE as deletePage }   from '@/app/api/pages/[id]/route';
import { prisma } from '@/lib/db';
import { makeRequest, makeAuthedRequest } from '../helpers';

const mockPage = {
  id: 'page-1',
  title: 'Home',
  slug: 'home',
  isPublished: true,
  publishedAt: new Date(),
  sortOrder: 0,
  pageType: 'standard',
  createdAt: new Date(),
};

// ── GET /api/pages ────────────────────────────────────────────────────────────
describe('GET /api/pages', () => {
  beforeEach(() => vi.resetAllMocks());

  it('returns an array of pages', async () => {
    vi.mocked(prisma.page.findMany).mockResolvedValue([mockPage] as never);
    const res = await listPages(makeRequest('http://localhost/api/pages'));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(Array.isArray(body)).toBe(true);
    expect(body[0].slug).toBe('home');
  });
});

// ── POST /api/pages ───────────────────────────────────────────────────────────
describe('POST /api/pages', () => {
  beforeEach(() => vi.resetAllMocks());

  it('401 when not authenticated', async () => {
    const req = makeRequest('http://localhost/api/pages', {
      method: 'POST',
      body: { title: 'New Page', slug: 'new-page' },
    });
    expect((await createPage(req)).status).toBe(401);
  });

  it('201 + returns new page with title and slug', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue(authedUser as never);
    vi.mocked(prisma.page.aggregate).mockResolvedValue({ _max: { sortOrder: 0 } } as never);
    vi.mocked(prisma.page.create).mockResolvedValue({ ...mockPage, id: 'page-new', slug: 'new-page' } as never);
    vi.mocked(prisma.siteConfig.findUnique).mockResolvedValue(null); // addPageToNav: no existing config yet
    vi.mocked(prisma.siteConfig.create).mockResolvedValue({} as never);
    const req = await makeAuthedRequest('http://localhost/api/pages', authedUser.id, {
      method: 'POST',
      body: { title: 'New Page', slug: 'new-page' },
    });
    const res = await createPage(req);
    expect(res.status).toBe(201);
    expect((await res.json()).id).toBe('page-new');
  });

  it('400 when title is missing', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue(authedUser as never);
    const req = await makeAuthedRequest('http://localhost/api/pages', authedUser.id, {
      method: 'POST',
      body: { slug: 'no-title' },
    });
    expect((await createPage(req)).status).toBe(400);
  });

  it('400 when slug is missing', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue(authedUser as never);
    const req = await makeAuthedRequest('http://localhost/api/pages', authedUser.id, {
      method: 'POST',
      body: { title: 'No Slug' },
    });
    expect((await createPage(req)).status).toBe(400);
  });
});

// ── GET /api/pages/:id ────────────────────────────────────────────────────────
describe('GET /api/pages/:id', () => {
  beforeEach(() => vi.resetAllMocks());

  it('returns page with blocks array', async () => {
    vi.mocked(prisma.page.findUnique).mockResolvedValue({ ...mockPage, blocks: [] } as never);
    const req = makeRequest('http://localhost/api/pages/page-1');
    const res = await getPage(req, { params: Promise.resolve({ id: 'page-1' }) });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.id).toBe('page-1');
    expect(Array.isArray(body.blocks)).toBe(true);
  });

  it('404 when page does not exist', async () => {
    vi.mocked(prisma.page.findUnique).mockResolvedValue(null);
    const req = makeRequest('http://localhost/api/pages/missing');
    expect((await getPage(req, { params: Promise.resolve({ id: 'missing' }) })).status).toBe(404);
  });

  it('404 (hidden) when the page is unpublished and caller is unauthenticated', async () => {
    vi.mocked(prisma.page.findUnique).mockResolvedValue({ ...mockPage, isPublished: false, blocks: [] } as never);
    const req = makeRequest('http://localhost/api/pages/page-1');
    expect((await getPage(req, { params: Promise.resolve({ id: 'page-1' }) })).status).toBe(404);
  });

  it('200 for an unpublished page when caller is authenticated', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue(authedUser as never);
    vi.mocked(prisma.page.findUnique).mockResolvedValue({ ...mockPage, isPublished: false, blocks: [] } as never);
    const req = await makeAuthedRequest('http://localhost/api/pages/page-1', authedUser.id);
    expect((await getPage(req, { params: Promise.resolve({ id: 'page-1' }) })).status).toBe(200);
  });
});

// ── PATCH /api/pages/:id ──────────────────────────────────────────────────────
describe('PATCH /api/pages/:id', () => {
  beforeEach(() => vi.resetAllMocks());

  it('401 when not authenticated', async () => {
    const req = makeRequest('http://localhost/api/pages/page-1', {
      method: 'PATCH',
      body: { title: 'Updated Title' },
    });
    expect((await updatePage(req, { params: Promise.resolve({ id: 'page-1' }) })).status).toBe(401);
  });

  it('returns the updated page', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue(authedUser as never);
    vi.mocked(prisma.page.findUnique).mockResolvedValue({ parentId: null } as never);
    vi.mocked(prisma.page.update).mockResolvedValue({ ...mockPage, title: 'Updated Title' } as never);
    const req = await makeAuthedRequest('http://localhost/api/pages/page-1', authedUser.id, {
      method: 'PATCH',
      body: { title: 'Updated Title' },
    });
    const res = await updatePage(req, { params: Promise.resolve({ id: 'page-1' }) });
    expect(res.status).toBe(200);
    expect((await res.json()).title).toBe('Updated Title');
  });
});

// ── DELETE /api/pages/:id ─────────────────────────────────────────────────────
describe('DELETE /api/pages/:id', () => {
  beforeEach(() => vi.resetAllMocks());

  it('401 when not authenticated', async () => {
    const req = makeRequest('http://localhost/api/pages/page-1', { method: 'DELETE' });
    expect((await deletePage(req, { params: Promise.resolve({ id: 'page-1' }) })).status).toBe(401);
  });

  it('returns success:true', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue(authedUser as never);
    vi.mocked(prisma.page.findUnique).mockResolvedValue({ slug: 'page-1', isPublished: false } as never);
    vi.mocked(prisma.page.findMany).mockResolvedValue([] as never); // no children
    vi.mocked(prisma.block.deleteMany).mockResolvedValue({ count: 0 } as never);
    vi.mocked(prisma.page.deleteMany).mockResolvedValue({ count: 1 } as never);
    const req = await makeAuthedRequest('http://localhost/api/pages/page-1', authedUser.id, { method: 'DELETE' });
    const res = await deletePage(req, { params: Promise.resolve({ id: 'page-1' }) });
    expect(res.status).toBe(200);
    expect((await res.json()).success).toBe(true);
  });

  it('never recurses infinitely when a page is its own parent (cycle guard)', async () => {
    // Regression test: parentId cycles must not cause unbounded recursion in collectDescendantIds.
    vi.mocked(prisma.user.findUnique).mockResolvedValue(authedUser as never);
    vi.mocked(prisma.page.findUnique).mockResolvedValue({ slug: 'page-1', isPublished: false } as never);
    vi.mocked(prisma.page.findMany).mockResolvedValue([{ id: 'page-1' }] as never); // "child" is itself
    vi.mocked(prisma.block.deleteMany).mockResolvedValue({ count: 0 } as never);
    vi.mocked(prisma.page.deleteMany).mockResolvedValue({ count: 1 } as never);
    const req = await makeAuthedRequest('http://localhost/api/pages/page-1', authedUser.id, { method: 'DELETE' });
    const res = await deletePage(req, { params: Promise.resolve({ id: 'page-1' }) });
    expect(res.status).toBe(200);
    expect((await res.json()).deleted).toBe(1);
  });
});
