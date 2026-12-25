// POST /api/ai/fill-block — suggests content for a block's text/copy fields via AI.
// Only touches copy-ish fields (string/text/textarea/richtext/markdown/number/url/select);
// colors, images and dynamic selectors are left untouched — the AI can't meaningfully pick those.
import { NextRequest, NextResponse } from 'next/server';
import { completeChat } from '@/lib/ai/provider';
import { requireAuth } from '@/lib/auth';

const FILLABLE_TYPES = new Set(['string', 'text', 'textarea', 'richtext', 'markdown', 'number', 'url', 'select']);

interface FieldInfo {
  name: string;
  type: string;
  title: string;
  placeholder?: string;
  description?: string;
  options?: { value: string; label: string }[];
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth(req);
  if (auth instanceof NextResponse) return auth;

  try {
    const { blockType, blockName, blockDescription, fields, currentData, pageContext } = await req.json();

    const fillable: FieldInfo[] = (fields ?? []).filter((f: FieldInfo) => FILLABLE_TYPES.has(f.type));
    if (fillable.length === 0) {
      return NextResponse.json({ values: {} });
    }

    const fieldsSpec = fillable.map(f => {
      const parts: string[] = [`"${f.name}" (${f.title}${f.type === 'number' ? ', number' : ''})`];
      if (f.description) parts.push(`hint: ${f.description}`);
      if (f.placeholder) parts.push(`example: ${f.placeholder}`);
      if (f.options?.length) parts.push(`must be exactly one of: ${f.options.map(o => o.value).join(', ')}`);
      return `- ${parts.join(' — ')}`;
    }).join('\n');

    const contextLine = pageContext?.title
      ? `This block lives on a page titled "${pageContext.title}"${pageContext.description ? ` (${pageContext.description})` : ''}.`
      : '';

    const systemPrompt =
      'You are a copywriting assistant for a website page-builder. Given a block type and its fields, ' +
      'write short, concrete, on-brand copy for each field. Reply with ONLY a raw JSON object mapping each ' +
      'field name to its suggested value (all values as strings, no markdown code fences, no commentary, no extra keys).';

    const exampleKeys = fillable.slice(0, 2).map(f => f.name);
    const example = JSON.stringify(Object.fromEntries(exampleKeys.map(k => [k, '...'])));

    const userPrompt =
      `Block type: ${blockType} (${blockName ?? blockType}).\n` +
      `${blockDescription ?? ''}\n` +
      `${contextLine}\n\n` +
      `Fields to fill (use these EXACT keys, not their labels):\n${fieldsSpec}\n\n` +
      `Current values (may be empty): ${JSON.stringify(currentData ?? {})}\n\n` +
      `Return JSON only, using the exact field keys given above, e.g. ${example}`;

    const raw = await completeChat([
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ]);

    const jsonText = raw.trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
    let values: Record<string, unknown>;
    try {
      values = JSON.parse(jsonText);
    } catch {
      const match = jsonText.match(/\{[\s\S]*\}/);
      if (!match) return NextResponse.json({ error: 'AI did not return valid JSON', raw }, { status: 502 });
      values = JSON.parse(match[0]);
    }

    // Match returned keys against the real field names — tolerate models that reply with the
    // field's label or different casing instead of the exact key we asked for.
    const byLowerName = new Map(fillable.map(f => [f.name.toLowerCase(), f.name]));
    const byLowerTitle = new Map(fillable.map(f => [f.title.toLowerCase(), f.name]));
    const cleaned: Record<string, string> = {};
    for (const [k, v] of Object.entries(values)) {
      const lower = k.toLowerCase();
      const realName = byLowerName.get(lower) ?? byLowerName.get(lower.replace(/[\s_-]/g, '')) ?? byLowerTitle.get(lower);
      if (realName && !(realName in cleaned)) cleaned[realName] = String(v);
    }

    return NextResponse.json({ values: cleaned });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Server error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
