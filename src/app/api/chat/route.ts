// /api/chat — AI chat with streaming (SSE)
// Provider priority: Gemini (if key + provider set) → Ollama (local fallback)
import { NextRequest } from 'next/server';
import { loadAiConfig, type AiConfig } from '@/lib/ai/provider';
import { searchChunks, hasAnyDocuments } from '@/lib/pdf-search';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { getFieldValue } from '@/lib/blocks/types';
import { hit, clientAddress } from '@/lib/rate-limit';

export const runtime = 'nodejs';

// ── SSE helpers ───────────────────────────────────────────────────────────────

function sseHeaders(): HeadersInit {
  return {
    'Content-Type':      'text/event-stream',
    'Cache-Control':     'no-cache, no-transform',
    'Connection':        'keep-alive',
    'X-Accel-Buffering': 'no',
  };
}

function encodeToken(token: string)   { return new TextEncoder().encode(`data: ${JSON.stringify({ token })}\n\n`); }
function encodeDone()                  { return new TextEncoder().encode(`data: ${JSON.stringify({ done: true })}\n\n`); }
function encodeError(msg: string)     { return new TextEncoder().encode(`data: ${JSON.stringify({ error: msg })}\n\n`); }

// Visitors get this; the cause goes to the server log.
const UNAVAILABLE = 'The assistant is not available right now.';

// ── Ollama streaming ──────────────────────────────────────────────────────────

async function streamOllama(
  controller: ReadableStreamDefaultController,
  msgs: { role: string; content: string }[],
  cfg: AiConfig,
) {
  let res: Response;
  try {
    res = await fetch(`${cfg.ollamaUrl}/api/chat`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ model: cfg.ollamaModel, messages: msgs, stream: true }),
    });
  } catch {
    console.error(`Chat: cannot connect to Ollama at ${cfg.ollamaUrl}. Is it running?`);
    controller.enqueue(encodeError(UNAVAILABLE));
    controller.enqueue(encodeDone());
    controller.close();
    return;
  }

  if (!res.ok || !res.body) {
    const txt = await res.text().catch(() => '');
    console.error(`Chat: Ollama error ${res.status}: ${txt.slice(0, 200)}`);
    controller.enqueue(encodeError(UNAVAILABLE));
    controller.enqueue(encodeDone());
    controller.close();
    return;
  }

  const reader  = res.body.getReader();
  const decoder = new TextDecoder();
  let   buffer  = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        try {
          const json = JSON.parse(trimmed);
          const token: string = json.message?.content ?? '';
          if (token) controller.enqueue(encodeToken(token));
          if (json.done) {
            controller.enqueue(encodeDone());
            controller.close();
            return;
          }
        } catch { /* skip malformed lines */ }
      }
    }
  } catch {
    controller.enqueue(encodeError('Ollama stream interrupted'));
  } finally {
    controller.close();
    reader.releaseLock();
  }
}

// ── Gemini streaming (OpenAI-compatible endpoint) ─────────────────────────────

async function streamGemini(
  controller: ReadableStreamDefaultController,
  msgs: { role: string; content: string }[],
  cfg: AiConfig,
) {
  const url = 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions';

  let res: Response;
  try {
    res = await fetch(url, {
      method:  'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${cfg.geminiKey}`,
      },
      body: JSON.stringify({
        model:       cfg.geminiModel,
        messages:    msgs,
        stream:      true,
        temperature: 0.7,
        max_tokens:  2048,
      }),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`Chat: Gemini connection error: ${msg}`);
    controller.enqueue(encodeError(UNAVAILABLE));
    controller.enqueue(encodeDone());
    controller.close();
    return;
  }

  if (!res.ok || !res.body) {
    const txt = await res.text().catch(() => '');
    console.error(`Chat: Gemini error ${res.status}: ${txt.slice(0, 200)}`);
    controller.enqueue(encodeError(UNAVAILABLE));
    controller.enqueue(encodeDone());
    controller.close();
    return;
  }

  const reader  = res.body.getReader();
  const decoder = new TextDecoder();
  let   buffer  = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || !trimmed.startsWith('data: ')) continue;

        const payload = trimmed.slice(6).trim();
        if (payload === '[DONE]') {
          controller.enqueue(encodeDone());
          controller.close();
          return;
        }

        try {
          const json = JSON.parse(payload);
          const token: string = json.choices?.[0]?.delta?.content ?? '';
          if (token) controller.enqueue(encodeToken(token));
        } catch { /* skip partial lines */ }
      }
    }
  } catch {
    controller.enqueue(encodeError('Gemini stream interrupted'));
  } finally {
    controller.close();
    reader.releaseLock();
  }
}

// ── PDF knowledge-base retrieval (RAG) ────────────────────────────────────────
// Simplified port of BrixCMS.Open's chatbot PDF search: instead of letting the
// model call a SearchAsync tool mid-conversation (agentic tool-calling), this
// always runs one retrieval pass before the LLM call and folds any relevant
// chunks into the system prompt. Skips entirely (no latency cost) when no
// PDFs have been ingested, or when nothing scores above the relevance floor.
const RELEVANCE_FLOOR = 0.35;

async function buildRagContext(message: string | undefined, pdfFilter: string | undefined): Promise<string> {
  if (!message || message.trim().length < 3) return '';
  if (!(await hasAnyDocuments())) return '';

  try {
    const results = await searchChunks(message, pdfFilter, 5);
    const relevant = results.filter(r => r.score >= RELEVANCE_FLOOR);
    if (relevant.length === 0) return '';

    const excerpts = relevant
      .map(r => `<excerpt file="${r.documentId}" page="${r.pageNumber}">${r.text}</excerpt>`)
      .join('\n');

    return `\n\nUse the following knowledge-base excerpts if they help answer the user's question. Cite the source file when you use one:\n${excerpts}`;
  } catch {
    return ''; // Ollama/embeddings unavailable — chat continues without RAG context
  }
}

// ── POST handler ──────────────────────────────────────────────────────────────

const MAX_MESSAGE = 4000;
const MAX_HISTORY = 20;

/** Only real conversation turns: a visitor must not add "system" messages. */
function cleanHistory(value: unknown): { role: string; content: string }[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(m => (m?.role === 'user' || m?.role === 'assistant') && typeof m.content === 'string' && m.content)
    .slice(-MAX_HISTORY)
    .map(m => ({ role: m.role, content: m.content.slice(0, MAX_MESSAGE) }));
}

/** The prompt and PDF filter come from the saved block, never from the visitor. */
async function loadChatBlock(req: NextRequest, blockId: unknown) {
  if (typeof blockId !== 'string') return null;
  const block = await prisma.block.findUnique({
    where: { id: blockId },
    select: { type: true, jsonData: true, page: { select: { isPublished: true } } },
  });
  if (!block || !['ChatBlock', 'FloatingChatBlock'].includes(block.type)) return null;
  if (!block.page.isPublished && !(await getCurrentUser(req))) return null;
  const data = block.jsonData ? JSON.parse(block.jsonData) : {};
  return { systemPrompt: getFieldValue(data, 'customPrompt', ''), pdfFilter: getFieldValue(data, 'pdfFilter', '') };
}

export async function POST(req: NextRequest) {
  try {
    // This route is public and every call can cost the site owner money.
    const wait = hit(`chat:${clientAddress(req)}`, 15, 60_000) || hit('chat', 300, 60 * 60_000);
    if (wait) {
      return new Response(encodeError('Too many messages. Please wait a moment.'), {
        status: 429,
        headers: { ...sseHeaders(), 'Retry-After': String(wait) },
      });
    }

    const body = await req.json();
    const block = await loadChatBlock(req, body.blockId);
    if (!block) return new Response(encodeError(UNAVAILABLE), { status: 404, headers: sseHeaders() });

    const { systemPrompt, pdfFilter } = block;
    const message = typeof body.message === 'string' ? body.message.slice(0, MAX_MESSAGE) : '';
    const history = cleanHistory(body.messages);

    const cfg = await loadAiConfig();

    const ragContext = await buildRagContext(message, pdfFilter);

    const sysContent: string =
      (systemPrompt ||
      'You are a helpful assistant for this website. Be friendly, concise and helpful. ' +
      'Respond in the same language the user writes in.') + ragContext;

    const msgs: { role: string; content: string }[] = [
      { role: 'system', content: sysContent },
      ...history,
      ...(message ? [{ role: 'user', content: message }] : []),
    ];

    // Resolve effective provider — fall back to Ollama if Gemini key is missing
    const useGemini = cfg.provider === 'gemini' && cfg.geminiKey.length > 0;

    const stream = new ReadableStream({
      async start(controller) {
        if (useGemini) {
          await streamGemini(controller, msgs, cfg);
        } else {
          await streamOllama(controller, msgs, cfg);
        }
      },
    });

    return new Response(stream, { headers: sseHeaders() });

  } catch (error) {
    console.error('Chat failed:', error);
    return new Response(
      encodeError(UNAVAILABLE),
      { status: 200, headers: sseHeaders() },
    );
  }
}
