// GET  /api/chatbot/pdfs — list ingested PDF knowledge-base documents
// POST /api/chatbot/pdfs — upload + ingest a PDF (extract, chunk, embed)
// Equivalent to ConfigurationController.UploadPdf / the PDF list in .NET.
import { NextRequest, NextResponse } from 'next/server';
import { requirePermission } from '@/lib/auth';
import { listDocuments, ingestPdfBuffer } from '@/lib/pdf-search';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const auth = await requirePermission(req, 'chatbot');
  if (auth instanceof NextResponse) return auth;

  const documents = await listDocuments();
  return NextResponse.json({ documents });
}

export async function POST(req: NextRequest) {
  const auth = await requirePermission(req, 'chatbot');
  if (auth instanceof NextResponse) return auth;

  const formData = await req.formData();
  const file = formData.get('file');
  if (!(file instanceof File) || !file.name.toLowerCase().endsWith('.pdf')) {
    return NextResponse.json({ error: 'Please select a valid PDF file.' }, { status: 400 });
  }

  if (file.size > 20 * 1024 * 1024) {
    return NextResponse.json({ error: 'The PDF is larger than 20 MB.' }, { status: 400 });
  }

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const chunkCount = await ingestPdfBuffer(buffer, file.name);
    return NextResponse.json({ success: true, documentId: file.name, chunkCount });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Error ingesting PDF';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
