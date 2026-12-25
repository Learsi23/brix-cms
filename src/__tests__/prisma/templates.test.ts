import { describe, it, expect } from 'vitest';
import { existsSync } from 'fs';
import path from 'path';
import { templates, templateNames } from '../../../prisma/templates';
import type { TemplateBlock } from '../../../prisma/templates/types';
import { getBlockDefinition } from '@/lib/blocks';
import { normalizeFields } from '@/lib/blocks/types';
import { FONT_OPTIONS } from '@/lib/theme';

const flatten = (blocks: TemplateBlock[]): TemplateBlock[] => blocks.flatMap(b => [b, ...flatten(b.children ?? [])]);

describe.each(Object.entries(templates))('template %s', (name, template) => {
  const blocks = template.pages.flatMap(p => flatten(p.blocks));

  it('is described for the installer and has a home page', () => {
    expect(Object.keys(templateNames)).toContain(name);
    expect(template.pages.filter(p => p.slug === '')).toHaveLength(1);
    expect(new Set(template.pages.map(p => p.slug)).size).toBe(template.pages.length);
    expect(FONT_OPTIONS.map(f => f.value)).toContain(template.theme.fontFamily);
  });

  it('only uses blocks and fields that the editor knows', () => {
    for (const { type, data } of blocks) {
      const definition = getBlockDefinition(type);
      expect(definition, type).toBeDefined();
      const fields = Object.keys(normalizeFields(definition!));
      for (const field of Object.keys(data)) expect(fields, `${type}.${field}`).toContain(field);
    }
  });

  it('has every picture, and no broken internal links', () => {
    const addresses = template.pages.map(p => (p.pageType === 'blog' ? `/blog/${p.slug}` : `/${p.slug}`));
    const values = [...blocks.flatMap(b => Object.values(b.data)), ...template.pages.map(p => p.ogImage ?? '')];
    for (const value of values.filter(v => /^\/\S*$/.test(v))) {
      if (value.startsWith('/images/')) expect(existsSync(path.join('public', value)), value).toBe(true);
      else expect([...addresses, '/admin'], value).toContain(value);
    }
  });
});
