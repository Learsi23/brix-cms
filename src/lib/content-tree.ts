// Shared helper for the public headless content API — builds a nested block
// tree (children attached to parents) the same way BrixCMS.Open's
// ApiController.BuildBlockNode does for /api/content/pages/:slug.

interface RawBlock {
  id: string;
  parentId: string | null;
  type: string;
  sortOrder: number;
  jsonData: string | null;
}

export interface BlockNode {
  id: string;
  parentId: string | null;
  type: string;
  sortOrder: number;
  data: unknown;
  children: BlockNode[];
}

function parseData(jsonData: string | null): unknown {
  if (!jsonData) return null;
  try { return JSON.parse(jsonData); } catch { return null; }
}

export function buildBlockTree(blocks: RawBlock[]): BlockNode[] {
  function buildNode(block: RawBlock): BlockNode {
    const children = blocks
      .filter(b => b.parentId === block.id)
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map(buildNode);

    return {
      id: block.id,
      parentId: block.parentId,
      type: block.type,
      sortOrder: block.sortOrder,
      data: parseData(block.jsonData),
      children,
    };
  }

  return blocks
    .filter(b => b.parentId === null)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map(buildNode);
}
