// GET /api/pages/:id/versions — list a page's undo-history snapshots.
import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { listPageVersions } from '@/lib/page-versions';

type Params = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: Params) {
  const auth = await requireAuth(req);
  if (auth instanceof NextResponse) return auth;

  const { id } = await params;
  const versions = await listPageVersions(id);
  return NextResponse.json({ versions });
}
