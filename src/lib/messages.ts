// Contact messages and newsletter sign-ups. They live in SiteConfig, one row
// each, under these key prefixes. Private: only /api/messages reads them.
import { createHash, randomUUID } from 'node:crypto';
import { prisma } from '@/lib/db';

const CONTACT = 'contact_';
const NEWSLETTER = 'newsletter_';

export interface StoredMessage {
  key: string;
  kind: 'contact' | 'newsletter';
  name: string;
  email: string;
  message: string;
  sentAt: string;
}

export async function saveContact(data: { name: string; email: string; message: string; recipientEmail?: string }) {
  await prisma.siteConfig.create({
    data: {
      key: `${CONTACT}${Date.now()}_${randomUUID()}`,
      value: JSON.stringify({ ...data, sentAt: new Date().toISOString() }),
    },
  });
}

/** Signing up twice keeps one row: the key is derived from the address. */
export async function saveSubscriber(email: string) {
  const address = email.toLowerCase();
  const key = `${NEWSLETTER}${createHash('sha256').update(address).digest('hex')}`;
  await prisma.siteConfig.upsert({
    where: { key },
    update: {},
    create: { key, value: JSON.stringify({ email: address, sentAt: new Date().toISOString() }) },
  });
}

export function isMessageKey(key: unknown): key is string {
  return typeof key === 'string' && (key.startsWith(CONTACT) || key.startsWith(NEWSLETTER));
}

export async function listMessages(): Promise<StoredMessage[]> {
  const rows = await prisma.siteConfig.findMany({
    where: { OR: [{ key: { startsWith: CONTACT } }, { key: { startsWith: NEWSLETTER } }] },
  });
  return rows
    // "_" is a wildcard in SQL LIKE, so check the prefix again here.
    .filter(row => isMessageKey(row.key))
    .map(row => {
      let data: Record<string, unknown> = {};
      try { data = JSON.parse(row.value) ?? {}; } catch { /* show the row empty, so it can be deleted */ }
      const text = (value: unknown) => (typeof value === 'string' ? value : '');
      return {
        key: row.key,
        kind: row.key.startsWith(NEWSLETTER) ? 'newsletter' as const : 'contact' as const,
        name: text(data.name),
        email: text(data.email),
        message: text(data.message),
        sentAt: text(data.sentAt),
      };
    })
    .sort((a, b) => b.sentAt.localeCompare(a.sentAt));
}
