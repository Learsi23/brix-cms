// GET    /api/messages          — contact messages and newsletter sign-ups
// DELETE /api/messages?key=...  — delete one
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requirePermission } from '@/lib/auth';
import { isMessageKey, listMessages } from '@/lib/messages';

export async function GET(req: NextRequest) {
  const auth = await requirePermission(req, 'messages');
  if (auth instanceof NextResponse) return auth;
  return NextResponse.json({ messages: await listMessages() });
}

export async function DELETE(req: NextRequest) {
  const auth = await requirePermission(req, 'messages');
  if (auth instanceof NextResponse) return auth;

  const key = req.nextUrl.searchParams.get('key');
  // SiteConfig also holds the site settings and the AI key: never delete those here.
  if (!isMessageKey(key)) return NextResponse.json({ error: 'Invalid key' }, { status: 400 });
  await prisma.siteConfig.deleteMany({ where: { key } });
  return NextResponse.json({ success: true });
}
