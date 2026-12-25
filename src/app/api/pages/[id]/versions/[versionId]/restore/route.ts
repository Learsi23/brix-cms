// POST /api/pages/:id/versions/:versionId/restore — roll a page back to a prior snapshot.
import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { restorePageVersion } from '@/lib/page-versions';

type Params = { params: Promise<{ id: string; versionId: string }> };

export async function POST(req: NextRequest, { params }: Params) {
  const auth = await requireAuth(req);
  if (auth instanceof NextResponse) return auth;

  const { id, versionId } = await params;
  const ok = await restorePageVersion(id, versionId, auth.email);
  if (!ok) {
    return NextResponse.json({ success: false, error: 'Version or page not found' }, { status: 404 });
  }
  return NextResponse.json({ success: true });
}
