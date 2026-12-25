// GET /api/content/pages/:slug — a single published page with its nested
// block tree. Equivalent to ApiController.ContentPage in .NET. Public,
// read-only, published-only — no auth required or checked.
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { buildBlockTree } from '@/lib/content-tree';

type Params = { params: Promise<{ slug: string }> };

export async function GET(_req: Request, { params }: Params) {
  const { slug } = await params;

  const page = await prisma.page.findFirst({ where: { isPublished: true, slug } });
  if (!page) {
    return NextResponse.json({ error: 'Page not found.' }, { status: 404 });
  }

  const blocks = await prisma.block.findMany({
    where: { pageId: page.id },
    orderBy: { sortOrder: 'asc' },
  });

  return NextResponse.json({
    id: page.id,
    title: page.title,
    slug: page.slug,
    description: page.description,
    ogImage: page.ogImage,
    metaKeywords: page.metaKeywords,
    publishedAt: page.publishedAt,
    pageType: page.pageType,
    blocks: buildBlockTree(blocks),
  });
}
