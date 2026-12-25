import { describe, it, expect, vi, beforeEach } from 'vitest';

const authedUser = { id: 'user-1', email: 'admin@example.com', name: 'Admin', role: 'admin', permissions: '[]', password: 'stored-hash' };

vi.mock('@/lib/db', () => ({
  prisma: {
    block: {
      update:     vi.fn(),
      delete:     vi.fn(),
      deleteMany: vi.fn(),
      findMany:   vi.fn(),
      findUnique: vi.fn(),
    },
    user: {
      findUnique: vi.fn(),
    },
  },
}));

import { PATCH, DELETE } from '@/app/api/blocks/[id]/route';
import { prisma } from '@/lib/db';
import { makeRequest, makeAuthedRequest } from '../helpers';

const mockBlock = {
  id: 'block-1',
  type: 'HeroBlock',
  sortOrder: 0,
  jsonData: '{"Title":{"Value":"Hello"}}',
  pageId: 'page-1',
  parentId: null,
};

// ── PATCH /api/blocks/:id ─────────────────────────────────────────────────────
describe('PATCH /api/blocks/:id', () => {
  beforeEach(() => vi.clearAllMocks());

  it('401 when not authenticated', async () => {
    const req = makeRequest('http://localhost/api/blocks/block-1', {
      method: 'PATCH',
      body: { jsonData: '{}' },
    });
    expect((await PATCH(req, { params: Promise.resolve({ id: 'block-1' }) })).status).toBe(401);
  });

  it('updates jsonData string and returns the block', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue(authedUser as never);
    vi.mocked(prisma.block.update).mockResolvedValue({ ...mockBlock, jsonData: '{"Title":{"Value":"World"}}' } as never);
    const req = await makeAuthedRequest('http://localhost/api/blocks/block-1', authedUser.id, {
      method: 'PATCH',
      body: { jsonData: '{"Title":{"Value":"World"}}' },
    });
    const res = await PATCH(req, { params: Promise.resolve({ id: 'block-1' }) });
    expect(res.status).toBe(200);
    expect((await res.json()).id).toBe('block-1');
  });

  it('serializes object jsonData to string automatically', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue(authedUser as never);
    const objectData = { Title: { Value: 'From object' } };
    vi.mocked(prisma.block.update).mockResolvedValue({ ...mockBlock, jsonData: JSON.stringify(objectData) } as never);
    const req = await makeAuthedRequest('http://localhost/api/blocks/block-1', authedUser.id, {
      method: 'PATCH',
      body: { jsonData: objectData },
    });
    const res = await PATCH(req, { params: Promise.resolve({ id: 'block-1' }) });
    expect(res.status).toBe(200);
    // update was called with a string, not an object
    const updateArg = vi.mocked(prisma.block.update).mock.calls[0][0];
    expect(typeof updateArg.data.jsonData).toBe('string');
  });

  it('404 when block does not exist', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue(authedUser as never);
    vi.mocked(prisma.block.update).mockRejectedValue(new Error('Record not found'));
    const req = await makeAuthedRequest('http://localhost/api/blocks/bad-id', authedUser.id, {
      method: 'PATCH',
      body: { jsonData: '{}' },
    });
    expect((await PATCH(req, { params: Promise.resolve({ id: 'bad-id' }) })).status).toBe(404);
  });

  it('merges a single field into the existing jsonData (live inline editing)', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue(authedUser as never);
    vi.mocked(prisma.block.findUnique).mockResolvedValue({ jsonData: '{"Title":{"Value":"Old"},"Subtitle":{"Value":"Keep me"}}' } as never);
    vi.mocked(prisma.block.update).mockResolvedValue(mockBlock as never);
    const req = await makeAuthedRequest('http://localhost/api/blocks/block-1', authedUser.id, {
      method: 'PATCH',
      body: { field: 'Title', value: 'New title' },
    });
    const res = await PATCH(req, { params: Promise.resolve({ id: 'block-1' }) });
    expect(res.status).toBe(200);
    const updateArg = vi.mocked(prisma.block.update).mock.calls[0][0];
    const saved = JSON.parse(updateArg.data.jsonData as string);
    expect(saved.Title.Value).toBe('New title');
    expect(saved.Subtitle.Value).toBe('Keep me'); // untouched fields survive the merge
  });

  it('404 on single-field update when the block does not exist', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue(authedUser as never);
    vi.mocked(prisma.block.findUnique).mockResolvedValue(null);
    const req = await makeAuthedRequest('http://localhost/api/blocks/bad-id', authedUser.id, {
      method: 'PATCH',
      body: { field: 'Title', value: 'New title' },
    });
    expect((await PATCH(req, { params: Promise.resolve({ id: 'bad-id' }) })).status).toBe(404);
  });
});

// ── DELETE /api/blocks/:id ────────────────────────────────────────────────────
describe('DELETE /api/blocks/:id', () => {
  beforeEach(() => vi.clearAllMocks());

  it('401 when not authenticated', async () => {
    const req = makeRequest('http://localhost/api/blocks/block-1', { method: 'DELETE' });
    expect((await DELETE(req, { params: Promise.resolve({ id: 'block-1' }) })).status).toBe(401);
  });

  it('deletes block + children + grandchildren, returns success', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue(authedUser as never);
    const child = { id: 'child-1', parentId: 'block-1' };
    vi.mocked(prisma.block.findMany).mockResolvedValue([child] as never);
    vi.mocked(prisma.block.deleteMany).mockResolvedValue({ count: 1 } as never);
    vi.mocked(prisma.block.delete).mockResolvedValue(mockBlock as never);
    const req = await makeAuthedRequest('http://localhost/api/blocks/block-1', authedUser.id, { method: 'DELETE' });
    const res = await DELETE(req, { params: Promise.resolve({ id: 'block-1' }) });
    expect(res.status).toBe(200);
    expect((await res.json()).success).toBe(true);
    // deleteMany called twice: once for grandchildren, once for children
    expect(prisma.block.deleteMany).toHaveBeenCalledTimes(2);
  });

  it('404 when block does not exist', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue(authedUser as never);
    vi.mocked(prisma.block.findMany).mockResolvedValue([] as never);
    vi.mocked(prisma.block.deleteMany).mockResolvedValue({ count: 0 } as never);
    vi.mocked(prisma.block.delete).mockRejectedValue(new Error('Not found'));
    const req = await makeAuthedRequest('http://localhost/api/blocks/bad-id', authedUser.id, { method: 'DELETE' });
    expect((await DELETE(req, { params: Promise.resolve({ id: 'bad-id' }) })).status).toBe(404);
  });
});
