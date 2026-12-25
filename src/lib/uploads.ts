// Shared rules for everything stored under public/uploads.
import path from 'path';

export const UPLOADS_DIR = path.join(process.cwd(), 'public', 'uploads');

/** Resolves a path inside the uploads folder, or null if it would escape it. */
export function resolveInUploads(...parts: string[]): string | null {
  if (parts.some(p => typeof p !== 'string' || p.includes('\0'))) return null;
  const target = path.join(UPLOADS_DIR, ...parts);
  // Compare with a separator: "/uploads-old" also starts with "/uploads".
  return target === UPLOADS_DIR || target.startsWith(UPLOADS_DIR + path.sep) ? target : null;
}

/** Like resolveInUploads, but never the uploads folder itself — for deletions. */
export function resolveBelowUploads(...parts: string[]): string | null {
  const target = resolveInUploads(...parts);
  return target === UPLOADS_DIR ? null : target;
}

/** Extensions served by /uploads/[...path]. Anything else (.html, .js...) is a 404. */
export const SERVED_TYPES: Record<string, string> = {
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.gif': 'image/gif', '.webp': 'image/webp',
  '.svg': 'image/svg+xml', '.bmp': 'image/bmp', '.tif': 'image/tiff', '.tiff': 'image/tiff', '.avif': 'image/avif',
  '.pdf': 'application/pdf', '.mp4': 'video/mp4', '.webm': 'video/webm', '.ogv': 'video/ogg', '.ogg': 'video/ogg',
};

export interface UploadKind { ext: string; mime: string; type: 'image' | 'document' | 'video' }

const ascii = (b: Buffer, start: number, end: number) => b.toString('latin1', start, end);

/**
 * Works out what a file really is from its first bytes. The browser-supplied
 * name and MIME type are ignored: they let anyone store an .html page labelled
 * image/png. The caller must save the file with the returned extension.
 */
export function detectUpload(b: Buffer): UploadKind | null {
  if (b.length < 4) return null;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: '.jpg', mime: 'image/jpeg', type: 'image' };
  if (b.readUInt32BE(0) === 0x89504e47) return { ext: '.png', mime: 'image/png', type: 'image' };
  if (/^GIF8[79]a/.test(ascii(b, 0, 6))) return { ext: '.gif', mime: 'image/gif', type: 'image' };
  if (ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 12) === 'WEBP') return { ext: '.webp', mime: 'image/webp', type: 'image' };
  if (ascii(b, 0, 2) === 'BM') return { ext: '.bmp', mime: 'image/bmp', type: 'image' };
  if (['II*\0', 'MM\0*'].includes(ascii(b, 0, 4))) return { ext: '.tiff', mime: 'image/tiff', type: 'image' };
  if (ascii(b, 0, 5) === '%PDF-') return { ext: '.pdf', mime: 'application/pdf', type: 'document' };
  if (ascii(b, 0, 4) === 'OggS') return { ext: '.ogv', mime: 'video/ogg', type: 'video' };
  if (b.readUInt32BE(0) === 0x1a45dfa3) return { ext: '.webm', mime: 'video/webm', type: 'video' };
  if (ascii(b, 4, 8) === 'ftyp') {
    return /avif|avis/.test(ascii(b, 8, 32))
      ? { ext: '.avif', mime: 'image/avif', type: 'image' }
      : { ext: '.mp4', mime: 'video/mp4', type: 'video' };
  }
  // SVG is text. It can carry script, so next.config.ts serves /uploads with a
  // policy that forbids running it.
  const head = b.toString('utf8', 0, 4096).replace(/^\uFEFF/, '').trimStart();
  if (/^(<\?xml[^>]*>\s*)?(<!--[\s\S]*?-->\s*)*(<!DOCTYPE svg[^>]*>\s*)?(<!--[\s\S]*?-->\s*)*<svg[\s>]/i.test(head)) {
    return { ext: '.svg', mime: 'image/svg+xml', type: 'image' };
  }
  return null;
}
