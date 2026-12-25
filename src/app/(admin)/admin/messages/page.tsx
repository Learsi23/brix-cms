'use client';

// What visitors sent through the contact form and newsletter blocks.
import { useEffect, useState } from 'react';
import type { StoredMessage } from '@/lib/messages';

type Kind = StoredMessage['kind'];

export default function MessagesPage() {
  const [messages, setMessages] = useState<StoredMessage[] | null>(null);
  const [error, setError] = useState('');
  const [kind, setKind] = useState<Kind>('contact');

  useEffect(() => {
    fetch('/api/messages')
      .then(async res => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        setMessages(data.messages);
      })
      .catch(err => setError(err.message || 'Could not load the messages'));
  }, []);

  async function remove(key: string) {
    if (!confirm('Delete this permanently?')) return;
    const res = await fetch(`/api/messages?key=${encodeURIComponent(key)}`, { method: 'DELETE' }).catch(() => null);
    if (res?.ok) setMessages(prev => prev?.filter(m => m.key !== key) ?? null);
    else setError('Could not delete it');
  }

  const shown = messages?.filter(m => m.kind === kind) ?? [];
  const tabs: { kind: Kind; label: string }[] = [
    { kind: 'contact', label: 'Contact form' },
    { kind: 'newsletter', label: 'Newsletter' },
  ];

  return (
    <div className="p-8 max-w-5xl">
      <h1 className="text-2xl font-black text-gray-900 mb-6">Messages</h1>

      {error && (
        <div role="alert" className="mb-4 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>
      )}

      <div className="flex gap-2 mb-4">
        {tabs.map(tab => (
          <button
            key={tab.kind}
            onClick={() => setKind(tab.kind)}
            aria-pressed={kind === tab.kind}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${kind === tab.kind ? 'bg-gray-900 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'}`}
          >
            {tab.label} ({messages?.filter(m => m.kind === tab.kind).length ?? 0})
          </button>
        ))}
      </div>

      {!messages && !error && <p className="text-sm text-gray-500">Loading...</p>}
      {messages && shown.length === 0 && (
        <p className="p-6 bg-white rounded-2xl border border-gray-200 text-sm text-gray-500">
          {kind === 'contact' ? 'No messages yet.' : 'No sign-ups yet.'}
        </p>
      )}

      <ul className="space-y-3">
        {shown.map(m => (
          <li key={m.key} className="p-5 bg-white rounded-2xl border border-gray-200">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                {m.name && <p className="font-semibold text-gray-900 break-words">{m.name}</p>}
                <a href={`mailto:${encodeURIComponent(m.email)}`} className="text-sm text-blue-600 hover:underline break-all">{m.email}</a>
              </div>
              <div className="flex items-center gap-4 flex-shrink-0">
                <time dateTime={m.sentAt} className="text-xs text-gray-500">{m.sentAt && new Date(m.sentAt).toLocaleString()}</time>
                <button onClick={() => remove(m.key)} className="text-xs text-red-600 hover:text-red-800">Delete</button>
              </div>
            </div>
            {m.message && <p className="mt-3 text-sm text-gray-700 whitespace-pre-wrap break-words">{m.message}</p>}
          </li>
        ))}
      </ul>
    </div>
  );
}
