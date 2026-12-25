// GET /api/search?q=... — full-text-ish search over published pages
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getFullPath } from '@/lib/page-utils';

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get('q') ?? '').trim().toLowerCase();
  if (!q) return NextResponse.json([]);

  const pages = await prisma.page.findMany({
    where: { isPublished: true },
    select: { id: true, title: true, slug: true, parentId: true, description: true },
    orderBy: { sortOrder: 'asc' },
  });

  const matches = pages.filter(
    p => p.title.toLowerCase().includes(q) || (p.description ?? '').toLowerCase().includes(q)
  );

  const results = await Promise.all(
    matches.slice(0, 20).map(async p => ({
      title: p.title,
      description: p.description ?? '',
      path: await getFullPath(p),
    }))
  );

  return NextResponse.json(results);
}
