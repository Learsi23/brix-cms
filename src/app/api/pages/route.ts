// GET /api/pages — listar páginas
// POST /api/pages — crear página
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { addPageToNav } from '@/lib/nav-sync';
import { getCurrentUser, requireAuth } from '@/lib/auth';

// GET is used both by the admin editor (needs every page, including drafts)
// and as read-only headless content access. Unauthenticated callers only see
// published pages; an authenticated admin sees everything.
export async function GET(req: NextRequest) {
  const user = await getCurrentUser(req);
  const pages = await prisma.page.findMany({
    where: user ? undefined : { isPublished: true },
    orderBy: { sortOrder: 'asc' },
    select: { id: true, title: true, slug: true, isPublished: true, publishedAt: true, sortOrder: true, pageType: true, parentId: true, createdAt: true },
  });
  return NextResponse.json(pages);
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth(req);
  if (auth instanceof NextResponse) return auth;

  try {
    const { title, slug, pageType = 'standard', description, ogImage, parentId } = await req.json();
    if (!title || !slug) {
      return NextResponse.json({ error: 'title y slug son requeridos' }, { status: 400 });
    }
    const parent = parentId ? await prisma.page.findUnique({ where: { id: parentId } }) : null;
    const maxOrder = await prisma.page.aggregate({
      _max: { sortOrder: true },
      where: parent ? { parentId } : { parentId: null },
    });
    const finalSlug = slug.toLowerCase().trim().replace(/\s+/g, '-');
    const page = await prisma.page.create({
      data: {
        title,
        slug: finalSlug,
        pageType,
        description: description || null,
        ogImage: ogImage || null,
        parentId: parent?.id ?? null,
        sortOrder: (maxOrder._max.sortOrder ?? -1) + 1,
      },
    });

    // Sync navbar/footer (like .NET CreatePage does)
    if (!parentId && pageType !== 'blog')
      await addPageToNav(title, finalSlug);

    return NextResponse.json(page, { status: 201 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Error del servidor';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
