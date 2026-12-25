// Preview page — equivalent to Preview.cshtml in .NET
// Shows the preview banner + a device-preview iframe pointing at /preview/[id]

import { notFound } from 'next/navigation';
import { prisma } from '@/lib/db';
import PreviewBanner from './PreviewBanner';

export default async function PreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const page = await prisma.page.findUnique({
    where: { id },
    include: { blocks: { orderBy: { sortOrder: 'asc' } } },
  });

  if (!page) return notFound();

  // Serialize all blocks for the publish button (same as .NET)
  const allBlocksForPublish = page.blocks
    .slice()
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map(b => ({
      originalId: b.id,
      type: b.type,
      jsonData: b.jsonData ?? '{}',
      sortOrder: b.sortOrder,
      parentId: b.parentId,
    }));

  const publishedAtStr = page.publishedAt
    ? new Date(page.publishedAt).toLocaleDateString('en-US', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : null;

  return (
    <PreviewBanner
      pageId={page.id}
      pageSlug={page.slug}
      isPublished={page.isPublished}
      publishedAt={publishedAtStr}
      allBlocksJson={JSON.stringify(allBlocksForPublish)}
      title={page.title}
      slug={page.slug}
      jsonData={page.jsonData ?? '{}'}
    />
  );
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const page = await prisma.page.findUnique({ where: { id }, select: { title: true } });
  return { title: `PREVIEW — ${page?.title ?? 'Page'}` };
}
