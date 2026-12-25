// Shared page-content renderer used by both the admin preview banner page
// (/admin/pages/[id]/preview) and the bare device-preview iframe target
// (/preview/[id]) — kept in one place so the two never drift apart.
import { prisma } from '@/lib/db';
import BlockRenderer from '@/components/blocks/BlockRenderer';
import type { BlockData } from '@/lib/blocks/types';
import { getBreadcrumbTrail, getBlogPosts } from '@/lib/page-utils';

export async function loadPreviewPage(id: string) {
  return prisma.page.findUnique({
    where: { id },
    include: { blocks: { orderBy: { sortOrder: 'asc' } } },
  });
}

type PreviewPage = NonNullable<Awaited<ReturnType<typeof loadPreviewPage>>>;

export async function PagePreviewContent({ page }: { page: PreviewPage }) {
  const allBlocks = page.blocks;
  const rootBlocks = allBlocks.filter(b => !b.parentId);
  const childrenByParent = allBlocks
    .filter(b => b.parentId)
    .reduce<Record<string, typeof allBlocks>>((acc, b) => {
      if (!acc[b.parentId!]) acc[b.parentId!] = [];
      acc[b.parentId!].push(b);
      return acc;
    }, {});

  const pageSettings = page.jsonData ? JSON.parse(page.jsonData) : {};
  const bgColor = pageSettings.BackgroundColor?.Value ?? '#ffffff';

  const hasBreadcrumb = allBlocks.some(b => b.type === 'BreadcrumbBlock');
  const breadcrumb = hasBreadcrumb ? await getBreadcrumbTrail(page) : undefined;
  const posts = allBlocks.some(b => b.type === 'BlogListBlock') ? await getBlogPosts() : undefined;

  return (
    <main style={{ backgroundColor: bgColor, minHeight: '100vh', width: '100%' }}>
      {rootBlocks.length === 0 ? (
        <div className="text-center py-20 text-gray-500">
          <p>📭 No blocks to display</p>
          <a href={`/admin/pages/${page.id}/edit`} className="text-indigo-600 text-sm mt-2 inline-block">
            ← Back to editor
          </a>
        </div>
      ) : (
        rootBlocks.map(block => {
          const data: BlockData = block.jsonData ? JSON.parse(block.jsonData) : {};
          const children = childrenByParent[block.id] ?? [];
          return (
            <div key={block.id}>
              <BlockRenderer
                type={block.type}
                data={data}
                blockId={block.id}
                blocks={children.map(c => ({ id: c.id, type: c.type, jsonData: c.jsonData }))}
                breadcrumb={breadcrumb}
                posts={posts}
              />
            </div>
          );
        })
      )}
    </main>
  );
}
