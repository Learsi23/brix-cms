// /api/config  -API for site configuration management

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requirePermission } from '@/lib/auth';

// The only rows this route may touch. SiteConfig also holds the AI key, the AI
// server address and visitors' contact messages — those are never served or
// written here (AI settings have their own route, /api/chat/config).
const PUBLIC_KEYS = new Set(['site', 'theme']);

// GET /api/config?key=site — intentionally public: the public site (navbar/footer,
// theme) reads this at render time.
export async function GET(req: NextRequest) {
  const key = req.nextUrl.searchParams.get('key') || 'site';
  if (!PUBLIC_KEYS.has(key)) return NextResponse.json({ error: 'Unknown config key' }, { status: 404 });
  const config = await prisma.siteConfig.findUnique({ where: { key } });
  if (!config) return NextResponse.json({ key, value: null });
  try {
    return NextResponse.json({ key, value: JSON.parse(config.value) });
  } catch {
    return NextResponse.json({ key, value: config.value });
  }
}

// POST /api/config — guardar configuración (admin only — was previously
// reachable unauthenticated, letting anyone overwrite site config)
export async function POST(req: NextRequest) {
  const auth = await requirePermission(req, 'configuration');
  if (auth instanceof NextResponse) return auth;

  try {
    const body = await req.json();
    const { key = 'site', value } = body as { key: string; value: unknown };
    if (!PUBLIC_KEYS.has(key)) return NextResponse.json({ error: 'Unknown config key' }, { status: 400 });
    const jsonValue = typeof value === 'string' ? value : JSON.stringify(value);
    const config = await prisma.siteConfig.upsert({
      where: { key },
      update: { value: jsonValue },
      create: { key, value: jsonValue },
    });
    return NextResponse.json({ success: true, config });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Error del servidor';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
