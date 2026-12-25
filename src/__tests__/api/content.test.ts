import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/db', () => ({
  prisma: {
    page: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
    },
    block: {
      findMany: vi.fn(),
    },
  },
}));

import { GET as listPages } from '@/app/api/content/pages/route';
import { GET as getPage } from '@/app/api/content/pages/[slug]/route';
import { GET as getBlocks } from '@/app/api/content/pages/[slug]/blocks/route';
import { prisma } from '@/lib/db';
import { makeRequest } from '../helpers';

const mockPage = {
  id: 'page-1',
  title: 'Home',
  slug: 'home',
  description: 'desc',
  ogImage: null,
  metaKeywords: 'a,b',
  publishedAt: new Date('2026-01-01'),
  sortOrder: 0,
  pageType: 'standard',
};

describe('GET /api/content/pages', () => {
  beforeEach(() => vi.clearAllMocks());

  it('always filters to published pages, regardless of auth', async () => {
    vi.mocked(prisma.page.findMany).mockResolvedValue([mockPage] as never);
    const res = await listPages();
    expect(res.status).toBe(200);
    expect(prisma.page.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { isPublished: true } })
    );
    const body = await res.json();
    expect(body).toHaveLength(1);
    expect(body[0].slug).toBe('home');
  });
});

describe('GET /api/content/pages/:slug', () => {
  beforeEach(() => vi.clearAllMocks());

  it('404s when no published page matches the slug', async () => {
    vi.mocked(prisma.page.findFirst).mockResolvedValue(null);
    const req = makeRequest('http://localhost/api/content/pages/missing');
    const res = await getPage(req, { params: Promise.resolve({ slug: 'missing' }) });
    expect(res.status).toBe(404);
  });

  it('returns the page with a nested block tree', async () => {
    vi.mocked(prisma.page.findFirst).mockResolvedValue(mockPage as never);
    vi.mocked(prisma.block.findMany).mockResolvedValue([
      { id: 'root-1', parentId: null, type: 'TextBlock', sortOrder: 0, jsonData: '{"Title":{"Value":"Hi"}}' },
      { id: 'child-1', parentId: 'root-1', type: 'CardBlock', sortOrder: 0, jsonData: null },
    ] as never);

    const req = makeRequest('http://localhost/api/content/pages/home');
    const res = await getPage(req, { params: Promise.resolve({ slug: 'home' }) });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.slug).toBe('home');
    expect(body.blocks).toHaveLength(1);
    expect(body.blocks[0].id).toBe('root-1');
    expect(body.blocks[0].data.Title.Value).toBe('Hi');
    expect(body.blocks[0].children).toHaveLength(1);
    expect(body.blocks[0].children[0].id).toBe('child-1');
  });
});

describe('GET /api/content/pages/:slug/blocks', () => {
  beforeEach(() => vi.clearAllMocks());

  it('404s when no published page matches the slug', async () => {
    vi.mocked(prisma.page.findFirst).mockResolvedValue(null);
    const req = makeRequest('http://localhost/api/content/pages/missing/blocks');
    const res = await getBlocks(req, { params: Promise.resolve({ slug: 'missing' }) });
    expect(res.status).toBe(404);
  });

  it('returns a flat list of blocks with parsed data', async () => {
    vi.mocked(prisma.page.findFirst).mockResolvedValue({ id: 'page-1' } as never);
    vi.mocked(prisma.block.findMany).mockResolvedValue([
      { id: 'b1', parentId: null, type: 'TextBlock', sortOrder: 0, jsonData: '{"Title":{"Value":"Hi"}}' },
      { id: 'b2', parentId: 'b1', type: 'CardBlock', sortOrder: 0, jsonData: 'not-json' },
    ] as never);

    const req = makeRequest('http://localhost/api/content/pages/home/blocks');
    const res = await getBlocks(req, { params: Promise.resolve({ slug: 'home' }) });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toHaveLength(2);
    expect(body[0].data.Title.Value).toBe('Hi');
    expect(body[1].data).toBeNull(); // malformed jsonData falls back to null, doesn't throw
  });
});
