// /api/chat/config — Get / Set AI chatbot configuration
// Supports: Ollama (local) and Gemini (cloud, OpenAI-compat endpoint)
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requirePermission } from '@/lib/auth';
import { encrypt } from '@/lib/encryption';

const KEYS = ['ollama_url', 'ollama_model', 'ai_provider', 'gemini_api_key', 'gemini_model'] as const;

function isHttpUrl(value: string): boolean {
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

// Previously reachable with zero auth check — anyone could read whether a Gemini
// key was set and overwrite the active AI provider/keys. Gated on the same
// "chatbot" permission that already protects the Chatbot admin page.
export async function GET(req: NextRequest) {
  const auth = await requirePermission(req, 'chatbot');
  if (auth instanceof NextResponse) return auth;

  try {
    const rows = await prisma.siteConfig.findMany({
      where: { key: { in: [...KEYS] } },
    });

    const cfg: Record<string, string> = {};
    for (const row of rows) cfg[row.key] = row.value;

    // Mask the Gemini key — only expose whether it is set
    return NextResponse.json({
      ...cfg,
      gemini_api_key:     cfg.gemini_api_key ? '••••••••' : '',
      gemini_key_is_set:  !!cfg.gemini_api_key,
    });
  } catch {
    return NextResponse.json({ error: 'Failed to get config' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const auth = await requirePermission(req, 'chatbot');
  if (auth instanceof NextResponse) return auth;

  try {
    const body = await req.json() as Record<string, string>;

    const allowed: (typeof KEYS[number])[] = [...KEYS];

    for (const key of allowed) {
      const val = body[key];
      if (val === undefined) continue;
      if (typeof val !== 'string') return NextResponse.json({ error: `Invalid ${key}` }, { status: 400 });
      if (key === 'ollama_url' && val !== '' && !isHttpUrl(val)) {
        return NextResponse.json({ error: 'The Ollama URL must start with http:// or https://' }, { status: 400 });
      }

      // Empty string on gemini_api_key = delete the key
      if (key === 'gemini_api_key' && val === '') {
        await prisma.siteConfig.deleteMany({ where: { key } });
        continue;
      }

      if (val !== '') {
        // The Gemini key is the only secret in this set — encrypt it at rest.
        const storedVal = key === 'gemini_api_key' ? encrypt(val) : val;
        await prisma.siteConfig.upsert({
          where:  { key },
          update: { value: storedVal },
          create: { key, value: storedVal },
        });
      }
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Failed to save config' }, { status: 500 });
  }
}
