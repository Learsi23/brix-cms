// GET /uploads/... — serves files uploaded while the site is running.
// `next start` only knows the files that were in public/ when it started, so
// without this route a new upload is a 404 until the next restart. Files known
// at startup are still served by Next itself and never reach this code.
import { createReadStream } from 'fs';
import { stat } from 'fs/promises';
import path from 'path';
import { Readable } from 'stream';
import { NextRequest, NextResponse } from 'next/server';
import { SERVED_TYPES, resolveBelowUploads } from '@/lib/uploads';

export const runtime = 'nodejs';

type Params = { params: Promise<{ path: string[] }> };

const notFound = () => new NextResponse('Not found', { status: 404 });

/** Parses a single "bytes=a-b" range. Undefined: send everything. Null: not satisfiable. */
function parseRange(header: string | null, size: number): { start: number; end: number } | null | undefined {
  const match = header?.match(/^bytes=(\d*)-(\d*)$/);
  if (!match || (!match[1] && !match[2])) return undefined;
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
  return start < size && start <= end ? { start, end } : null;
}

export async function GET(req: NextRequest, { params }: Params) {
  const { path: parts } = await params;
  const file = resolveBelowUploads(...parts);
  const type = file && SERVED_TYPES[path.extname(file).toLowerCase()];
  if (!file || !type) return notFound();

  const info = await stat(file).catch(() => null);
  if (!info?.isFile()) return notFound();

  const etag = `W/"${info.size.toString(16)}-${Math.floor(info.mtimeMs).toString(16)}"`;
  const headers: Record<string, string> = {
    'Content-Type': type,
    'Cache-Control': 'public, max-age=0, must-revalidate',
    'Accept-Ranges': 'bytes',
    ETag: etag,
  };
  if (req.headers.get('if-none-match') === etag) return new NextResponse(null, { status: 304, headers });

  // Browsers ask for videos in pieces; Safari refuses to play them otherwise.
  const range = parseRange(req.headers.get('range'), info.size);
  if (range === null) {
    return new NextResponse(null, { status: 416, headers: { 'Content-Range': `bytes */${info.size}` } });
  }
  headers['Content-Length'] = String(range ? range.end - range.start + 1 : info.size);
  if (range) headers['Content-Range'] = `bytes ${range.start}-${range.end}/${info.size}`;

  const body = Readable.toWeb(createReadStream(file, range)) as ReadableStream;
  return new NextResponse(body, { status: range ? 206 : 200, headers });
}
