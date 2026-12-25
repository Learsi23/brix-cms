// POST /api/contact — public. Used by ContactFormBlock and NewsletterBlock.
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { hit, clientAddress } from '@/lib/rate-limit';
import { saveContact, saveSubscriber } from '@/lib/messages';

const email = z.string().trim().max(254).regex(/^[^\s@]+@[^\s@]+$/);

const Newsletter = z.object({ type: z.literal('newsletter'), email });
const Contact = z.object({
  name: z.string().trim().min(1).max(200),
  email,
  message: z.string().trim().min(1).max(5000),
  recipientEmail: z.string().max(254).optional(),
});

export async function POST(req: NextRequest) {
  const wait = hit(`contact:${clientAddress(req)}`, 5, 60_000) || hit('contact', 200, 60 * 60_000);
  if (wait) {
    return NextResponse.json({ error: 'Too many messages. Try again later.' }, { status: 429, headers: { 'Retry-After': String(wait) } });
  }

  const body = await req.json().catch(() => null);

  if (body?.type === 'newsletter') {
    const signup = Newsletter.safeParse(body);
    if (!signup.success) return NextResponse.json({ error: 'Invalid email' }, { status: 400 });
    await saveSubscriber(signup.data.email);
    return NextResponse.json({ success: true });
  }

  const contact = Contact.safeParse(body);
  if (!contact.success) return NextResponse.json({ error: 'Missing or invalid fields' }, { status: 400 });
  await saveContact(contact.data);
  return NextResponse.json({ success: true });
}
