import { describe, it, expect } from 'vitest';
import { detectUpload, resolveInUploads, resolveBelowUploads, UPLOADS_DIR } from '@/lib/uploads';

describe('detectUpload', () => {
  it('rejects HTML and unknown content', () => {
    expect(detectUpload(Buffer.from('<script>1</script>'))).toBeNull();
    expect(detectUpload(Buffer.from('<!DOCTYPE html><svg></svg>'))).toBeNull();
    expect(detectUpload(Buffer.from(''))).toBeNull();
  });

  it.each([
    [Buffer.from('89504e470d0a1a0a', 'hex'), '.png'],
    [Buffer.from('ffd8ffe000104a46', 'hex'), '.jpg'],
    [Buffer.from('GIF89a....'), '.gif'],
    [Buffer.from('RIFF1234WEBPVP8 '), '.webp'],
    [Buffer.from('%PDF-1.7'), '.pdf'],
    [Buffer.from('\0\0\0\x20ftypavif\0\0\0\0'), '.avif'],
    [Buffer.from('\0\0\0\x20ftypisom\0\0\0\0'), '.mp4'],
    [Buffer.from('<?xml version="1.0"?>\n<!-- logo -->\n<svg xmlns="x"></svg>'), '.svg'],
  ])('recognises %#', (bytes, ext) => {
    expect(detectUpload(bytes)?.ext).toBe(ext);
  });
});

describe('upload paths', () => {
  it('never leave the uploads folder', () => {
    expect(resolveInUploads('photos')).toContain('photos');
    expect(resolveInUploads('')).toBe(UPLOADS_DIR);
    expect(resolveInUploads('../secret')).toBeNull();
    expect(resolveInUploads('../uploads-old/a.png')).toBeNull();
    expect(resolveInUploads('a', '../../..')).toBeNull();
  });

  it('refuse the uploads folder itself for deletions', () => {
    expect(resolveBelowUploads('', '.')).toBeNull();
    expect(resolveBelowUploads('a', '..')).toBeNull();
    expect(resolveBelowUploads('a', 'b.png')).toContain('b.png');
  });
});
