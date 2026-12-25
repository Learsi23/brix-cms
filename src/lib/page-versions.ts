// Full-page undo history — equivalent to BrixCMS.Open's PageVersionService.
// A snapshot captures a page's own fields plus every block (roots and children,
// with their ORIGINAL ids preserved) as they were at one instant, so restoring
// can remap parent/child links the same way the publish endpoint does when
// importing a freshly-edited block tree.
import { prisma } from '@/lib/db';

/** Keep at most this many snapshots per page — older ones are pruned after each save. */
export const MAX_VERSIONS_PER_PAGE = 20;

interface BlockSnapshot {
  originalId: string;
  type: string;
  jsonData: string | null;
  sortOrder: number;
  parentId: string | null;
}

/** Snapshots the page's CURRENT (pre-change) state. Call this before overwriting a
 *  page's blocks/fields so the previous state becomes a restore point. Best-effort —
 *  callers should swallow errors rather than block the save/publish over history. */
export async function snapshotPageVersion(pageId: string, label: string, createdByEmail?: string | null) {
  const page = await prisma.page.findUnique({ where: { id: pageId } });
  if (!page) return;

  const blocks = await prisma.block.findMany({ where: { pageId }, orderBy: { sortOrder: 'asc' } });
  const blocksJson = JSON.stringify(
    blocks.map(b => ({ originalId: b.id, type: b.type, jsonData: b.jsonData, sortOrder: b.sortOrder, parentId: b.parentId }))
  );

  await prisma.pageVersion.create({
    data: {
      pageId,
      label,
      createdByEmail: createdByEmail ?? null,
      title: page.title,
      slug: page.slug,
      jsonData: page.jsonData,
      description: page.description,
      ogImage: page.ogImage,
      metaKeywords: page.metaKeywords,
      blocksJson,
    },
  });

  // Prune beyond the cap so history doesn't grow unbounded.
  const extra = await prisma.pageVersion.findMany({
    where: { pageId },
    orderBy: { createdAt: 'desc' },
    skip: MAX_VERSIONS_PER_PAGE,
    select: { id: true },
  });
  if (extra.length > 0) {
    await prisma.pageVersion.deleteMany({ where: { id: { in: extra.map(v => v.id) } } });
  }
}

export async function listPageVersions(pageId: string) {
  return prisma.pageVersion.findMany({ where: { pageId }, orderBy: { createdAt: 'desc' } });
}

/** Restores a page to a prior snapshot. Snapshots the CURRENT state first (labeled
 *  "Before restore") so restoring is itself undoable. */
export async function restorePageVersion(pageId: string, versionId: string, adminEmail?: string | null): Promise<boolean> {
  const version = await prisma.pageVersion.findFirst({ where: { id: versionId, pageId } });
  const page = await prisma.page.findUnique({ where: { id: pageId } });
  if (!version || !page) return false;

  await snapshotPageVersion(pageId, 'Before restore', adminEmail);

  await prisma.page.update({
    where: { id: pageId },
    data: {
      title: version.title,
      slug: version.slug ?? page.slug,
      jsonData: version.jsonData,
      description: version.description,
      ogImage: version.ogImage,
      metaKeywords: version.metaKeywords,
    },
  });

  await prisma.block.deleteMany({ where: { pageId } });

  const snapshots: BlockSnapshot[] = JSON.parse(version.blocksJson || '[]');
  const idMap = new Map<string, string>();

  for (const b of snapshots.filter(s => s.parentId === null)) {
    const created = await prisma.block.create({
      data: { pageId, type: b.type, jsonData: b.jsonData, sortOrder: b.sortOrder, parentId: null },
    });
    idMap.set(b.originalId, created.id);
  }
  for (const b of snapshots.filter(s => s.parentId !== null)) {
    const newParentId = b.parentId ? idMap.get(b.parentId) ?? null : null;
    const created = await prisma.block.create({
      data: { pageId, type: b.type, jsonData: b.jsonData, sortOrder: b.sortOrder, parentId: newParentId },
    });
    idMap.set(b.originalId, created.id);
  }

  return true;
}
