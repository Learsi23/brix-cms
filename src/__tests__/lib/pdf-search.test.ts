import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('@/lib/db', () => ({
  prisma: {
    documentChunk: {
      findMany: vi.fn(),
      deleteMany: vi.fn(),
      create: vi.fn(),
      count: vi.fn(),
    },
  },
}));

vi.mock('@/lib/ai/provider', () => ({
  loadAiConfig: vi.fn().mockResolvedValue({ ollamaUrl: 'http://localhost:11434' }),
}));

vi.mock('pdf-parse', () => {
  const getText = vi.fn();
  const destroy = vi.fn();
  return {
    PDFParse: vi.fn(function () { return { getText, destroy }; }),
    __mockGetText: getText,
  };
});

import { prisma } from '@/lib/db';
import { splitIntoChunks, searchChunks, hasAnyDocuments, listDocuments, ingestPdfBuffer } from '@/lib/pdf-search';

function embeddingFetchResponse(embedding: number[]) {
  return { ok: true, json: async () => ({ embedding }) } as Response;
}

describe('splitIntoChunks', () => {
  it('returns the whole text as one chunk when short enough', () => {
    expect(splitIntoChunks('a short sentence')).toEqual(['a short sentence']);
  });

  it('returns no chunks for empty text', () => {
    expect(splitIntoChunks('   ')).toEqual([]);
  });

  it('splits long text into ~maxWords-word chunks', () => {
    const text = Array.from({ length: 200 }, (_, i) => `word${i}`).join(' ');
    const chunks = splitIntoChunks(text, 80, 100000);
    expect(chunks).toHaveLength(3); // 80 + 80 + 40
    expect(chunks[0].split(' ')).toHaveLength(80);
    expect(chunks[2].split(' ')).toHaveLength(40);
  });

  it('splits a single very long word by character count', () => {
    const text = 'x'.repeat(1200);
    const chunks = splitIntoChunks(text, 80, 500);
    expect(chunks).toHaveLength(3);
    expect(chunks[0]).toHaveLength(500);
  });
});

describe('searchChunks', () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => vi.unstubAllGlobals());

  it('ranks chunks by cosine similarity to the query, highest first', async () => {
    vi.mocked(prisma.documentChunk.findMany).mockResolvedValue([
      { documentId: 'a.pdf', pageNumber: 1, text: 'unrelated', embedding: JSON.stringify([0, 1]) },
      { documentId: 'a.pdf', pageNumber: 2, text: 'relevant',  embedding: JSON.stringify([1, 0]) },
    ] as never);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(embeddingFetchResponse([1, 0])));

    const results = await searchChunks('query', undefined, 5);
    expect(results[0].text).toBe('relevant');
    expect(results[0].score).toBeCloseTo(1, 5);
    expect(results[1].score).toBeCloseTo(0, 5);
  });

  it('filters to a comma-separated documentId list', async () => {
    vi.mocked(prisma.documentChunk.findMany).mockResolvedValue([] as never);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(embeddingFetchResponse([1, 0])));

    await searchChunks('query', 'a.pdf, b.pdf', 5);
    expect(prisma.documentChunk.findMany).toHaveBeenCalledWith({
      where: { documentId: { in: ['a.pdf', 'b.pdf'] } },
    });
  });

  it('returns an empty array without calling the embedding API when there are no chunks', async () => {
    vi.mocked(prisma.documentChunk.findMany).mockResolvedValue([] as never);
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    const results = await searchChunks('query', undefined, 5);
    expect(results).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('hasAnyDocuments', () => {
  beforeEach(() => vi.clearAllMocks());

  it('reflects whether any chunks exist', async () => {
    vi.mocked(prisma.documentChunk.count).mockResolvedValue(0);
    expect(await hasAnyDocuments()).toBe(false);
    vi.mocked(prisma.documentChunk.count).mockResolvedValue(3);
    expect(await hasAnyDocuments()).toBe(true);
  });
});

describe('listDocuments', () => {
  beforeEach(() => vi.clearAllMocks());

  it('groups chunks by documentId with page and chunk counts', async () => {
    vi.mocked(prisma.documentChunk.findMany).mockResolvedValue([
      { documentId: 'b.pdf', pageNumber: 1 },
      { documentId: 'a.pdf', pageNumber: 1 },
      { documentId: 'a.pdf', pageNumber: 1 },
      { documentId: 'a.pdf', pageNumber: 2 },
    ] as never);

    const docs = await listDocuments();
    expect(docs).toEqual([
      { documentId: 'a.pdf', pageCount: 2, chunkCount: 3 },
      { documentId: 'b.pdf', pageCount: 1, chunkCount: 1 },
    ]);
  });
});

describe('ingestPdfBuffer', () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => vi.unstubAllGlobals());

  it('extracts, chunks and embeds each page, replacing prior chunks for the same document', async () => {
    const pdfParse = await import('pdf-parse');
    const mockGetText = (pdfParse as unknown as { __mockGetText: ReturnType<typeof vi.fn> }).__mockGetText;
    mockGetText.mockResolvedValue({
      pages: [
        { num: 1, text: 'first page content' },
        { num: 2, text: '' }, // blank pages are skipped
      ],
    });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(embeddingFetchResponse([0.1, 0.2])));

    const count = await ingestPdfBuffer(Buffer.from('fake pdf'), 'doc.pdf');

    expect(prisma.documentChunk.deleteMany).toHaveBeenCalledWith({ where: { documentId: 'doc.pdf' } });
    expect(prisma.documentChunk.create).toHaveBeenCalledTimes(1);
    expect(count).toBe(1);
    const createArg = vi.mocked(prisma.documentChunk.create).mock.calls[0][0];
    expect(createArg.data.documentId).toBe('doc.pdf');
    expect(createArg.data.pageNumber).toBe(1);
    expect(JSON.parse(createArg.data.embedding)).toEqual([0.1, 0.2]);
  });
});
