// PDF semantic search for the chatbot — a simplified port of BrixCMS.Open's
// SemanticSearch/DataIngestor/ChunkingUtility. .NET lets the LLM call
// SearchAsync/ListDocumentsAsync as agentic tools mid-conversation
// (Microsoft.Extensions.AI function-calling); this port instead always runs a
// retrieval step before the LLM call and injects matching chunks into the
// system prompt — same end-user capability (the bot can answer from PDF
// content), far less moving parts, and works with any provider regardless of
// tool-calling support.
//
// Embeddings always use local Ollama (same choice .NET made — needed for PDF
// search to work without a cloud embedding API), via the all-minilm model.
// Chunks + their embeddings are persisted in DocumentChunk (unlike .NET's
// in-memory vector store, so ingested PDFs survive a server restart), and
// search does a brute-force cosine-similarity scan — fine for the size of
// knowledge base a self-hosted site realistically ingests.
import { prisma } from '@/lib/db';
import { loadAiConfig } from '@/lib/ai/provider';

const EMBEDDING_MODEL = process.env.OLLAMA_EMBEDDING_MODEL || 'all-minilm';

export interface SearchResult {
  documentId: string;
  pageNumber: number;
  text: string;
  score: number;
}

export interface DocumentInfo {
  documentId: string;
  pageCount: number;
  chunkCount: number;
}

async function getEmbedding(text: string): Promise<number[]> {
  const cfg = await loadAiConfig();
  const res = await fetch(`${cfg.ollamaUrl}/api/embeddings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: EMBEDDING_MODEL, prompt: text }),
  });
  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(`Ollama embedding error ${res.status}: ${txt.slice(0, 200)}`);
  }
  const json = await res.json();
  const embedding = json.embedding as number[] | undefined;
  if (!embedding) throw new Error('Ollama returned no embedding');
  return embedding;
}

/** Splits text into ~maxWords-word chunks, matching BrixCMS.Open's ChunkingUtility. */
export function splitIntoChunks(text: string, maxWords = 80, maxChars = 500): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length <= maxWords && text.length <= maxChars) return text.trim() ? [text.trim()] : [];

  if (words.length <= 1) {
    const chunks: string[] = [];
    for (let i = 0; i < text.length; i += maxChars) {
      chunks.push(text.slice(i, i + maxChars));
    }
    return chunks;
  }

  const result: string[] = [];
  let current = '';
  let count = 0;
  for (const word of words) {
    if ((count > 0 && count >= maxWords) || (current.length + word.length + 1 > maxChars && count > 0)) {
      result.push(current.trimEnd());
      current = '';
      count = 0;
    }
    current += word + ' ';
    count++;
  }
  if (current.trim()) result.push(current.trimEnd());
  return result;
}

function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0, normA = 0, normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

/** Extracts, chunks and embeds a PDF, replacing any existing chunks for the same documentId. */
export async function ingestPdfBuffer(buffer: Buffer, documentId: string): Promise<number> {
  const { PDFParse } = await import('pdf-parse');
  const parser = new PDFParse({ data: buffer });
  let result;
  try {
    result = await parser.getText();
  } finally {
    await parser.destroy();
  }

  await prisma.documentChunk.deleteMany({ where: { documentId } });

  let chunkCount = 0;
  for (const page of result.pages) {
    const cleaned = page.text.replace(/\r?\n/g, ' ').trim();
    if (!cleaned) continue;

    for (const chunkText of splitIntoChunks(cleaned)) {
      const embedding = await getEmbedding(chunkText);
      await prisma.documentChunk.create({
        data: { documentId, pageNumber: page.num, text: chunkText, embedding: JSON.stringify(embedding) },
      });
      chunkCount++;
    }
  }

  return chunkCount;
}

export async function deleteDocument(documentId: string): Promise<void> {
  await prisma.documentChunk.deleteMany({ where: { documentId } });
}

export async function listDocuments(): Promise<DocumentInfo[]> {
  const chunks = await prisma.documentChunk.findMany({ select: { documentId: true, pageNumber: true } });
  const byDoc = new Map<string, { pages: Set<number>; count: number }>();
  for (const c of chunks) {
    const entry = byDoc.get(c.documentId) ?? { pages: new Set<number>(), count: 0 };
    entry.pages.add(c.pageNumber);
    entry.count++;
    byDoc.set(c.documentId, entry);
  }
  return Array.from(byDoc.entries())
    .map(([documentId, v]) => ({ documentId, pageCount: v.pages.size, chunkCount: v.count }))
    .sort((a, b) => a.documentId.localeCompare(b.documentId));
}

export async function hasAnyDocuments(): Promise<boolean> {
  const count = await prisma.documentChunk.count();
  return count > 0;
}

/**
 * Ranks stored chunks by cosine similarity to `query`. `documentIdFilter` accepts
 * a comma-separated list of filenames (matches BrixCMS.Open's PdfFiles field),
 * or is ignored when empty.
 */
export async function searchChunks(query: string, documentIdFilter: string | undefined, maxResults = 5): Promise<SearchResult[]> {
  const filters = (documentIdFilter ?? '')
    .split(',')
    .map(f => f.trim())
    .filter(Boolean);

  const chunks = await prisma.documentChunk.findMany({
    where: filters.length > 0 ? { documentId: { in: filters } } : undefined,
  });
  if (chunks.length === 0) return [];

  const queryVector = await getEmbedding(query);

  return chunks
    .map(c => ({
      documentId: c.documentId,
      pageNumber: c.pageNumber,
      text: c.text,
      score: cosineSimilarity(queryVector, JSON.parse(c.embedding)),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, maxResults);
}
