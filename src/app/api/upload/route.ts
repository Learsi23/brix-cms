// /api/upload — multipart file upload (single or batch)
// Saves to public/uploads/{folder}/ and records in the Media table.
import { NextRequest, NextResponse } from 'next/server';
import { writeFile, mkdir, access } from 'fs/promises';
import path from 'path';
import { prisma } from '@/lib/db';
import { requirePermission } from '@/lib/auth';
import { detectUpload, resolveInUploads } from '@/lib/uploads';

export const runtime = 'nodejs';

const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20 MB per file

// ── helpers ────────────────────────────────────────────────────────────────────

async function fileExists(filePath: string): Promise<boolean> {
  try { await access(filePath); return true; } catch { return false; }
}

/** Returns a filename with the detected extension that does not already exist in `dir`. */
async function uniqueFilename(dir: string, original: string, ext: string): Promise<string> {
  // Sanitise: keep letters, digits, dots, dashes, underscores
  const safe = original.replace(/[^a-zA-Z0-9.\-_]/g, '_');
  const base = path.basename(safe, path.extname(safe)).replace(/^\.+/, '').slice(0, 100) || 'file';

  let filename = `${base}${ext}`;
  let counter  = 1;
  while (await fileExists(path.join(dir, filename))) {
    filename = `${base}_${counter}${ext}`;
    counter++;
  }
  return filename;
}

// ── POST /api/upload ──────────────────────────────────────────────────────────

export async function POST(req: NextRequest) {
  const auth = await requirePermission(req, 'media');
  if (auth instanceof NextResponse) return auth;

  try {
    const formData = await req.formData();

    // Accept one or more files under the field name "file"
    const rawFiles = formData.getAll('file');
    const folder   = ((formData.get('folder') as string) ?? '').replace(/^\/+|\/+$/g, '');

    if (!rawFiles.length) {
      return NextResponse.json({ error: 'No files received' }, { status: 400 });
    }

    // Validate target directory (prevent path traversal)
    const targetDir = resolveInUploads(folder);
    if (!targetDir) {
      return NextResponse.json({ error: 'Invalid folder path' }, { status: 400 });
    }

    await mkdir(targetDir, { recursive: true });

    const uploaded: Array<{ path: string; filename: string; size: number; type: string }> = [];
    const errors:   Array<{ name: string; error: string }> = [];

    for (const raw of rawFiles) {
      if (!(raw instanceof File)) continue;

      const file = raw as File;

      // ── Size validation ────────────────────────────────────────────────────
      if (file.size > MAX_FILE_SIZE) {
        errors.push({ name: file.name, error: `File too large (max 20 MB): ${file.name}` });
        continue;
      }

      // ── Type validation (by content, not by the name or type sent) ─────────
      const buffer     = Buffer.from(await file.arrayBuffer());
      const kind       = detectUpload(buffer);
      if (!kind) {
        errors.push({ name: file.name, error: 'Unsupported file type' });
        continue;
      }

      // ── Write to disk ──────────────────────────────────────────────────────
      const filename   = await uniqueFilename(targetDir, file.name, kind.ext);
      const dest       = path.join(targetDir, filename);
      await writeFile(dest, buffer);

      const publicPath = folder
        ? `/uploads/${folder}/${filename}`
        : `/uploads/${filename}`;

      // ── Persist to DB ──────────────────────────────────────────────────────
      await prisma.media.upsert({
        where:  { path: publicPath },
        update: { size: file.size, mimeType: kind.mime, filename },
        create: {
          filename,
          path:     publicPath,
          folder:   folder ?? '',
          type:     kind.type,
          size:     file.size,
          mimeType: kind.mime,
        },
      });

      uploaded.push({ path: publicPath, filename, size: file.size, type: kind.type });
    }

    // Return 207 (Multi-Status) when there are partial failures
    const status = errors.length > 0 && uploaded.length === 0 ? 400
                 : errors.length > 0                           ? 207
                 :                                               200;

    return NextResponse.json({ success: uploaded.length > 0, files: uploaded, errors }, { status });

  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Upload failed';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
