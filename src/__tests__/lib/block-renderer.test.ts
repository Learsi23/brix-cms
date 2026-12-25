import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { getAllBlockDefinitions } from '@/lib/blocks';

describe('BlockRenderer', () => {
  it('draws every block that the editor offers', () => {
    const source = readFileSync('src/components/blocks/BlockRenderer.tsx', 'utf8');
    const missing = getAllBlockDefinitions({ includeHidden: true })
      .filter(b => !b.child) // drawn by the block they belong to
      .map(b => b.type)
      .filter(type => !source.includes(`case '${type}'`));
    expect(missing).toEqual([]);
  });
});
