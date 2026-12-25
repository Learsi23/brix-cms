// GET /api/content/pages — public headless content-delivery API.
// Equivalent to ApiController.ContentPages in .NET. Always published-only,
// regardless of caller auth — this is the read-only surface for external
// frontends (Astro, SvelteKit, mobile apps, …); admin CRUD lives under
// /api/pages instead.
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET() {
  const pages = await prisma.page.findMany({
    where: { isPublished: true },
    orderBy: { sortOrder: 'asc' },
    select: {
      id: true,
      title: true,
      slug: true,
      description: true,
      ogImage: true,
      metaKeywords: true,
      publishedAt: true,
      sortOrder: true,
      pageType: true,
    },
  });

  return NextResponse.json(pages);
}
