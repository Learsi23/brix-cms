'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getFieldValue } from '@/lib/blocks/types';
import type { BlockData } from '@/lib/blocks/types';

interface SearchResult {
  title: string;
  description: string;
  path: string;
}

export default function SearchBlock({ data }: { data: BlockData }) {
  const placeholder = getFieldValue(data, 'Placeholder', 'Search…');
  const noResultsText = getFieldValue(data, 'NoResultsText', 'No results found.');
  const bgColor = getFieldValue(data, 'BackgroundColor', 'transparent');
  const inputBgColor = getFieldValue(data, 'InputBackgroundColor', '#ffffff');
  const textColor = getFieldValue(data, 'TextColor', '#111827');
  const accentColor = getFieldValue(data, 'AccentColor', '#10b981');
  const maxWidth = getFieldValue(data, 'MaxWidth', '500px');

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[] | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const q = query.trim();
    if (!q) { setResults(null); return; }
    setLoading(true);
    const timeout = setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(q)}`)
        .then(r => r.ok ? r.json() : [])
        .then((data: SearchResult[]) => setResults(data))
        .catch(() => setResults([]))
        .finally(() => setLoading(false));
    }, 300);
    return () => clearTimeout(timeout);
  }, [query]);

  return (
    <div style={{ backgroundColor: bgColor, padding: '2rem 1rem' }}>
      <div style={{ maxWidth, margin: '0 auto', position: 'relative' }}>
        <div style={{ position: 'relative' }}>
          <i className="fas fa-search" style={{ position: 'absolute', left: '0.9rem', top: '50%', transform: 'translateY(-50%)', color: '#9ca3af', fontSize: '0.85rem' }} />
          <input
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder={placeholder}
            style={{
              width: '100%',
              padding: '0.7rem 1rem 0.7rem 2.3rem',
              borderRadius: '0.75rem',
              border: '1px solid #e5e7eb',
              backgroundColor: inputBgColor,
              color: textColor,
              fontSize: '0.95rem',
              outline: 'none',
            }}
          />
        </div>

        {query.trim() !== '' && (
          <div
            style={{
              marginTop: '0.5rem',
              borderRadius: '0.75rem',
              border: '1px solid #e5e7eb',
              backgroundColor: '#ffffff',
              overflow: 'hidden',
              boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
            }}
          >
            {loading && (
              <p style={{ padding: '0.9rem 1rem', fontSize: '0.85rem', color: '#9ca3af' }}>Searching…</p>
            )}
            {!loading && results !== null && results.length === 0 && (
              <p style={{ padding: '0.9rem 1rem', fontSize: '0.85rem', color: '#9ca3af' }}>{noResultsText}</p>
            )}
            {!loading && results !== null && results.map((r, i) => (
              <Link
                key={r.path + i}
                href={r.path || '/'}
                style={{
                  display: 'block',
                  padding: '0.75rem 1rem',
                  borderTop: i === 0 ? 'none' : '1px solid #f3f4f6',
                  textDecoration: 'none',
                }}
              >
                <span style={{ display: 'block', fontWeight: 700, fontSize: '0.9rem', color: accentColor }}>{r.title}</span>
                {r.description && (
                  <span style={{ display: 'block', fontSize: '0.8rem', color: '#6b7280', marginTop: '0.15rem' }}>{r.description}</span>
                )}
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
