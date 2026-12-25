// GET /api/content/pages/:slug/blocks — flat list of raw blocks for a
// published page, for custom renderers that want the un-nested list.
// Equivalent to ApiController.ContentBlocks in .NET.
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

type Params = { params: Promise<{ slug: string }> };

export async function GET(_req: Request, { params }: Params) {
  const { slug } = await params;

  const page = await prisma.page.findFirst({
    where: { isPublished: true, slug },
    select: { id: true },
  });
  if (!page) {
    return NextResponse.json({ error: 'Page not found.' }, { status: 404 });
  }

  const rawBlocks = await prisma.block.findMany({
    where: { pageId: page.id },
    orderBy: { sortOrder: 'asc' },
    select: { id: true, parentId: true, type: true, sortOrder: true, jsonData: true },
  });

  const blocks = rawBlocks.map(b => {
    let data: unknown = null;
    if (b.jsonData) {
      try { data = JSON.parse(b.jsonData); } catch { /* malformed JSON — return null data */ }
    }
    return { id: b.id, parentId: b.parentId, type: b.type, sortOrder: b.sortOrder, data };
  });

  return NextResponse.json(blocks);
}
