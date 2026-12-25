import { describe, it, expect, vi, beforeEach } from 'vitest';

const authedUser = { id: 'user-1', email: 'admin@example.com', name: 'Admin', role: 'admin', permissions: '[]', password: 'stored-hash' };

vi.mock('@/lib/db', () => ({
  prisma: {
    user: { findUnique: vi.fn() },
  },
}));

vi.mock('@/lib/pdf-search', () => ({
  listDocuments: vi.fn(),
  ingestPdfBuffer: vi.fn(),
  deleteDocument: vi.fn(),
}));

import { NextRequest } from 'next/server';
import { GET, POST } from '@/app/api/chatbot/pdfs/route';
import { DELETE } from '@/app/api/chatbot/pdfs/[documentId]/route';
import { prisma } from '@/lib/db';
import { listDocuments, ingestPdfBuffer, deleteDocument } from '@/lib/pdf-search';
import { signSessionToken, COOKIE_NAME } from '@/lib/session-token';
import { sessionStamp } from '@/lib/auth';
import { makeRequest, makeAuthedRequest } from '../helpers';

/** POST helpers need a real multipart body — makeAuthedRequest only JSON-encodes. */
async function makeAuthedFormRequest(url: string, userId: string, formData: FormData): Promise<NextRequest> {
  const token = await signSessionToken(userId, sessionStamp(authedUser.password));
  return new NextRequest(url, {
    method: 'POST',
    body: formData,
    headers: { Cookie: `${COOKIE_NAME}=${token}` },
  });
}

describe('GET /api/chatbot/pdfs', () => {
  beforeEach(() => vi.clearAllMocks());

  it('401 when not authenticated', async () => {
    const req = makeRequest('http://localhost/api/chatbot/pdfs');
    expect((await GET(req)).status).toBe(401);
  });

  it('returns the ingested document list', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue(authedUser as never);
    vi.mocked(listDocuments).mockResolvedValue([{ documentId: 'a.pdf', pageCount: 2, chunkCount: 5 }]);
    const req = await makeAuthedRequest('http://localhost/api/chatbot/pdfs', authedUser.id);
    const res = await GET(req);
    expect(res.status).toBe(200);
    expect((await res.json()).documents).toHaveLength(1);
  });
});

describe('POST /api/chatbot/pdfs', () => {
  beforeEach(() => vi.clearAllMocks());

  it('401 when not authenticated', async () => {
    const req = makeRequest('http://localhost/api/chatbot/pdfs', { method: 'POST' });
    expect((await POST(req)).status).toBe(401);
  });

  it('400 when no PDF file is provided', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue(authedUser as never);
    const req = await makeAuthedFormRequest('http://localhost/api/chatbot/pdfs', authedUser.id, new FormData());
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it('ingests a valid PDF upload and returns the chunk count', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue(authedUser as never);
    vi.mocked(ingestPdfBuffer).mockResolvedValue(7);

    const formData = new FormData();
    formData.append('file', new File([new Blob(['fake pdf bytes'])], 'manual.pdf', { type: 'application/pdf' }));
    const req = await makeAuthedFormRequest('http://localhost/api/chatbot/pdfs', authedUser.id, formData);

    const res = await POST(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.documentId).toBe('manual.pdf');
    expect(body.chunkCount).toBe(7);
    expect(ingestPdfBuffer).toHaveBeenCalledWith(expect.any(Buffer), 'manual.pdf');
  });
});

describe('DELETE /api/chatbot/pdfs/:documentId', () => {
  beforeEach(() => vi.clearAllMocks());

  it('401 when not authenticated', async () => {
    const req = makeRequest('http://localhost/api/chatbot/pdfs/a.pdf', { method: 'DELETE' });
    const res = await DELETE(req, { params: Promise.resolve({ documentId: 'a.pdf' }) });
    expect(res.status).toBe(401);
  });

  it('deletes the document and returns success', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue(authedUser as never);
    const req = await makeAuthedRequest('http://localhost/api/chatbot/pdfs/a.pdf', authedUser.id, { method: 'DELETE' });
    const res = await DELETE(req, { params: Promise.resolve({ documentId: 'a.pdf' }) });
    expect(res.status).toBe(200);
    expect(deleteDocument).toHaveBeenCalledWith('a.pdf');
  });
});
