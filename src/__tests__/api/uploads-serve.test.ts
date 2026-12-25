import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { mkdtempSync, rmSync, writeFileSync, mkdirSync } from 'fs';
import path from 'path';
import { GET } from '@/app/uploads/[...path]/route';
import { UPLOADS_DIR } from '@/lib/uploads';
import { makeRequest } from '../helpers';

let dir = '';
beforeAll(() => {
  mkdirSync(UPLOADS_DIR, { recursive: true });
  dir = mkdtempSync(path.join(UPLOADS_DIR, 'vitest-'));
  writeFileSync(path.join(dir, 'a.mp4'), '0123456789');
  writeFileSync(path.join(dir, 'a.html'), '<script>1</script>');
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

function get(parts: string[], range?: string) {
  const req = makeRequest('http://localhost/uploads/x');
  if (range) req.headers.set('range', range);
  return GET(req, { params: Promise.resolve({ path: parts }) });
}

describe('GET /uploads/*', () => {
  it('serves a file with its type, whole or in ranges', async () => {
    const folder = path.basename(dir);
    const whole = await get([folder, 'a.mp4']);
    expect([whole.status, whole.headers.get('content-type'), await whole.text()]).toEqual([200, 'video/mp4', '0123456789']);

    const part = await get([folder, 'a.mp4'], 'bytes=2-4');
    expect([part.status, part.headers.get('content-range'), await part.text()]).toEqual([206, 'bytes 2-4/10', '234']);
    const tail = await get([folder, 'a.mp4'], 'bytes=-3');
    expect(await tail.text()).toBe('789');
    expect((await get([folder, 'a.mp4'], 'bytes=50-')).status).toBe(416);
  });

  it('404 outside the folder, for folders and for types it does not serve', async () => {
    const folder = path.basename(dir);
    for (const parts of [['..', '..', 'package.json'], ['..', '..', '.env'], ['..\\..\\package.json'], [folder], [folder, 'a.html'], [folder, 'none.png']]) {
      expect((await get(parts)).status, parts.join('/')).toBe(404);
    }
  });
});
