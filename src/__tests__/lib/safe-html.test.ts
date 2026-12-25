import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'fs';
import path from 'path';
import { safeHtml } from '@/lib/safe-html';

describe('safeHtml', () => {
  it.each([
    '<script>alert(1)</script>',
    '<img src=x onerror=alert(1)>',
    '<a href="javascript:alert(1)">x</a>',
    '<a href="&#106;avascript:alert(1)">x</a>',
    '<svg onload=alert(1)></svg>',
    '<iframe srcdoc="<script>alert(1)</script>"></iframe>',
    '<iframe src="https://attacker.test/"></iframe>',
  ])('removes active content: %s', html => {
    expect(safeHtml(html)).not.toMatch(/alert|script|onerror|onload|attacker/i);
  });

  it('keeps normal formatting and video embeds', () => {
    const html = '<h2 class="x" style="color:red">Hi</h2><p><strong>a</strong> <a href="/about">b</a></p>';
    expect(safeHtml(html)).toBe(html);
    expect(safeHtml('<iframe src="https://www.youtube.com/embed/abc"></iframe>')).toContain('youtube.com/embed/abc');
  });

  it('every block that renders raw HTML uses it', () => {
    const dir = path.resolve('src/components');
    const files = readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter(f => f.endsWith('.tsx'));
    expect(files.length).toBeGreaterThan(50);
    for (const file of files) {
      const raw = readFileSync(path.join(dir, file), 'utf8').match(/__html:(?!\s*safeHtml\()/g);
      expect(raw, file).toBeNull();
    }
  });
});
