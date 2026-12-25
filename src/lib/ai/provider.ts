// Shared AI provider (non-streaming) — same Gemini/Ollama config as /api/chat,
// used by one-shot content generation features like "Fill with AI".
import { prisma } from '@/lib/db';
import { encrypt, decrypt, isEncrypted } from '@/lib/encryption';

export interface AiConfig {
  provider: 'ollama' | 'gemini';
  ollamaUrl: string;
  ollamaModel: string;
  geminiKey: string;
  geminiModel: string;
}

export interface ChatMessage {
  role: string;
  content: string;
}

export async function loadAiConfig(): Promise<AiConfig> {
  const defaults: AiConfig = {
    provider: 'ollama',
    ollamaUrl: process.env.OLLAMA_URL ?? 'http://localhost:11434',
    ollamaModel: process.env.OLLAMA_MODEL ?? 'llama3.2',
    geminiKey: process.env.GEMINI_API_KEY ?? '',
    geminiModel: 'gemini-2.5-flash-lite',
  };

  try {
    const rows = await prisma.siteConfig.findMany({
      where: { key: { in: ['ollama_url', 'ollama_model', 'ai_provider', 'gemini_api_key', 'gemini_model'] } },
    });
    const cfg: Record<string, string> = {};
    for (const r of rows) cfg[r.key] = r.value;

    let geminiKey = defaults.geminiKey;
    if (cfg.gemini_api_key) {
      if (isEncrypted(cfg.gemini_api_key)) {
        geminiKey = decrypt(cfg.gemini_api_key);
      } else {
        // Legacy plaintext key saved before encryption-at-rest was added —
        // use it as-is, and transparently re-encrypt it in place so it never
        // has to be re-entered by hand.
        geminiKey = cfg.gemini_api_key;
        await prisma.siteConfig.update({
          where: { key: 'gemini_api_key' },
          data: { value: encrypt(geminiKey) },
        });
      }
    }

    return {
      provider: (cfg.ai_provider as 'ollama' | 'gemini') ?? defaults.provider,
      ollamaUrl: cfg.ollama_url ?? defaults.ollamaUrl,
      ollamaModel: cfg.ollama_model ?? defaults.ollamaModel,
      geminiKey,
      geminiModel: cfg.gemini_model ?? defaults.geminiModel,
    };
  } catch {
    return defaults;
  }
}

async function completeOllama(msgs: ChatMessage[], cfg: AiConfig): Promise<string> {
  const res = await fetch(`${cfg.ollamaUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: cfg.ollamaModel, messages: msgs, stream: false }),
  });
  if (!res.ok) throw new Error(`Ollama error: ${res.status}`);
  const json = await res.json();
  return json.message?.content ?? '';
}

async function completeGemini(msgs: ChatMessage[], cfg: AiConfig): Promise<string> {
  const url = 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions';
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${cfg.geminiKey}`,
    },
    body: JSON.stringify({ model: cfg.geminiModel, messages: msgs, stream: false, temperature: 0.7, max_tokens: 2048 }),
  });
  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(`Gemini error ${res.status}: ${txt.slice(0, 200)}`);
  }
  const json = await res.json();
  return json.choices?.[0]?.message?.content ?? '';
}

/** Sends a one-shot (non-streaming) chat completion to whichever provider is configured. */
export async function completeChat(msgs: ChatMessage[], cfg?: AiConfig): Promise<string> {
  const config = cfg ?? await loadAiConfig();
  const useGemini = config.provider === 'gemini' && config.geminiKey.length > 0;
  return useGemini ? completeGemini(msgs, config) : completeOllama(msgs, config);
}
