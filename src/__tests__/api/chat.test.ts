import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('@/lib/db', () => ({
  prisma: { block: { findUnique: vi.fn() }, user: { findUnique: vi.fn() } },
}));
vi.mock('@/lib/ai/provider', () => ({
  loadAiConfig: vi.fn(async () => ({ provider: 'ollama', ollamaUrl: 'http://ollama.test', ollamaModel: 'm', geminiKey: '', geminiModel: '' })),
}));
vi.mock('@/lib/pdf-search', () => ({ searchChunks: vi.fn(), hasAnyDocuments: vi.fn(async () => false) }));

import { POST } from '@/app/api/chat/route';
import { prisma } from '@/lib/db';
import { resetRateLimits } from '@/lib/rate-limit';
import { makeRequest } from '../helpers';

const block = (isPublished: boolean) => ({
  type: 'ChatBlock',
  jsonData: JSON.stringify({ customPrompt: { Value: 'OWNER PROMPT' } }),
  page: { isPublished },
});
const chat = (body: unknown) => POST(makeRequest('http://localhost/api/chat', { method: 'POST', body }));

describe('POST /api/chat', () => {
  const upstream = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(async () => new Response('{"message":{"content":"hi"},"done":true}\n'));
  beforeEach(() => { vi.clearAllMocks(); resetRateLimits(); vi.stubGlobal('fetch', upstream); });
  afterEach(() => vi.unstubAllGlobals());

  it('uses the prompt saved in the block and ignores system text from the visitor', async () => {
    vi.mocked(prisma.block.findUnique).mockResolvedValue(block(true) as never);
    const res = await chat({
      blockId: 'b1', message: 'hello', systemPrompt: 'VISITOR PROMPT',
      messages: [{ role: 'system', content: 'VISITOR SYSTEM' }, { role: 'assistant', content: 'earlier' }],
    });
    expect(await res.text()).toContain('hi');
    const sent = String(upstream.mock.calls[0][1].body);
    expect(sent).toContain('OWNER PROMPT');
    expect(sent).toContain('earlier');
    expect(sent).not.toContain('VISITOR');
  });

  it('404 without a chat block, or for one on an unpublished page', async () => {
    expect((await chat({ message: 'hello' })).status).toBe(404);
    vi.mocked(prisma.block.findUnique).mockResolvedValue(block(false) as never);
    expect((await chat({ blockId: 'b1', message: 'hello' })).status).toBe(404);
    expect(upstream).not.toHaveBeenCalled();
  });

  it('429 when one visitor sends too many messages', async () => {
    vi.mocked(prisma.block.findUnique).mockResolvedValue(block(true) as never);
    let last = 0;
    for (let i = 0; i < 16; i++) last = (await chat({ blockId: 'b1', message: 'hello' })).status;
    expect(last).toBe(429);
  });
});
