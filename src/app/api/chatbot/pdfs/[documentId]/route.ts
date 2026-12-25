// DELETE /api/chatbot/pdfs/:documentId — remove a PDF's chunks from the knowledge base.
// Equivalent to ConfigurationController.DeletePdf in .NET.
import { NextRequest, NextResponse } from 'next/server';
import { requirePermission } from '@/lib/auth';
import { deleteDocument } from '@/lib/pdf-search';

type Params = { params: Promise<{ documentId: string }> };

export async function DELETE(req: NextRequest, { params }: Params) {
  const auth = await requirePermission(req, 'chatbot');
  if (auth instanceof NextResponse) return auth;

  const { documentId } = await params;
  await deleteDocument(decodeURIComponent(documentId));
  return NextResponse.json({ success: true });
}
