import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

import '@/lib/blocks/index';
import { getAllBlockDefinitions } from '@/lib/blocks/registry';
import { normalizeFields } from '@/lib/blocks/types';

// Regression guard for a real bug found in production: a block's editor form
// (definition) and its public renderer must agree on field key names/casing —
// otherwise editing a block through the admin UI silently does nothing, because
// the form writes under one key while the renderer reads a different one
// (e.g. HeroBlock/VideoBlock/ProductCardBlock previously had camelCase
// definitions but PascalCase-only renderers).
describe('Block field consistency — definition vs renderer', () => {
  const compDir = path.resolve(__dirname, '../../components/blocks');

  for (const def of getAllBlockDefinitions({ includeHidden: true })) {
    const compPath = path.join(compDir, `${def.type}.tsx`);
    if (!fs.existsSync(compPath)) continue; // child-only blocks render inline from their parent

    it(`${def.type}: every field the renderer reads from its own data exists in the definition`, () => {
      const compSrc = fs.readFileSync(compPath, 'utf8');
      // Only match `getFieldValue(data, 'X', ...)` — i.e. reads from the block's OWN
      // data prop, not a mapped child's parsed jsonData (which belongs to a different
      // block's definition and is intentionally handled elsewhere).
      const readFields = [...compSrc.matchAll(/getFieldValue\(\s*data\s*,\s*["']([^"']+)["']/g)].map(m => m[1]);
      if (readFields.length === 0) return; // pure group/container block, nothing to check

      const fieldNames = new Set(Object.keys(normalizeFields(def)));
      const missing = readFields.filter(f => !fieldNames.has(f));

      expect(missing, `${def.type} renderer reads [${missing.join(', ')}] but the definition has no matching field — editing this block via the form cannot affect it`).toEqual([]);
    });
  }
});
