'use client';

import { useState } from 'react';

interface PreviewBannerProps {
  pageId: string;
  pageSlug: string;
  isPublished: boolean;
  publishedAt: string | null;
  allBlocksJson: string;
  title: string;
  slug: string;
  jsonData: string;
}

type Device = 'desktop' | 'tablet' | 'mobile';

const DEVICE_WIDTH: Record<Device, string> = { desktop: '100%', tablet: '768px', mobile: '375px' };

export default function PreviewBanner({
  pageId,
  isPublished,
  publishedAt,
  allBlocksJson,
  title,
  slug,
  jsonData,
}: PreviewBannerProps) {
  const [publishing, setPublishing] = useState(false);
  const [published, setPublished] = useState(false);
  const [device, setDevice] = useState<Device>('desktop');

  async function publishFromPreview() {
    if (!confirm('Publish this page? It will become publicly visible.')) return;

    setPublishing(true);
    try {
      const blocks = JSON.parse(allBlocksJson);
      const res = await fetch(`/api/pages/${pageId}/publish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, slug, jsonData, blocks }),
      });
      const result = await res.json();
      if (result.success) {
        setPublished(true);
        setTimeout(() => {
          window.location.href = `/admin/pages/${pageId}/edit`;
        }, 1000);
      } else {
        alert('❌ Error publishing: ' + result.error);
      }
    } catch (e) {
      alert('❌ Network error: ' + (e as Error).message);
    } finally {
      setPublishing(false);
    }
  }

  const isDesktop = device === 'desktop';

  return (
    <>
      <div className="fixed top-0 left-0 right-0 bg-amber-500 text-white text-center py-3 z-50 shadow-lg flex items-center justify-center gap-4 flex-wrap text-sm">
        <span>🔍 PREVIEW MODE</span>

        {isPublished ? (
          <span className="bg-green-600 px-3 py-1 rounded-full text-xs font-bold">
            ✅ Published — {publishedAt}
          </span>
        ) : (
          <span className="bg-gray-700 px-3 py-1 rounded-full text-xs font-bold">
            📝 Draft
          </span>
        )}

        <div className="flex items-center gap-1 bg-black/10 rounded-full p-1">
          <button
            type="button"
            onClick={() => setDevice('desktop')}
            title="Desktop"
            className={`px-3 py-1 rounded-full text-xs font-bold transition-colors ${device === 'desktop' ? 'bg-white/25' : ''}`}
          >
            🖥️ Desktop
          </button>
          <button
            type="button"
            onClick={() => setDevice('tablet')}
            title="Tablet (768px)"
            className={`px-3 py-1 rounded-full text-xs font-bold transition-colors ${device === 'tablet' ? 'bg-white/25' : ''}`}
          >
            📱 Tablet
          </button>
          <button
            type="button"
            onClick={() => setDevice('mobile')}
            title="Mobile (375px)"
            className={`px-3 py-1 rounded-full text-xs font-bold transition-colors ${device === 'mobile' ? 'bg-white/25' : ''}`}
          >
            📱 Mobile
          </button>
        </div>

        <a href={`/admin/pages/${pageId}/edit`} className="underline font-bold text-sm">
          ← Back to Editor
        </a>

        <button
          onClick={publishFromPreview}
          disabled={publishing || published}
          className={`px-4 py-1.5 rounded text-sm font-bold transition-colors ${published ? 'bg-green-800' : 'bg-green-600 hover:bg-green-700'} disabled:opacity-75`}
        >
          {published ? '✅ Published' : publishing ? '⏳ Publishing...' : '🚀 Publish'}
        </button>
      </div>

      <div style={{ paddingTop: '60px' }} />

      {/* Real iframe viewport (not a shrunk div) so Tailwind's sm:/md:/lg:
          breakpoints actually re-trigger when resized. */}
      <iframe
        title="Device preview"
        src={`/preview/${pageId}`}
        style={{
          width: DEVICE_WIDTH[device],
          height: isDesktop ? 'calc(100vh - 60px)' : 'calc(100vh - 108px)',
          border: isDesktop ? 0 : '1px solid #cbd5e1',
          borderRadius: isDesktop ? 0 : 16,
          boxShadow: isDesktop ? 'none' : '0 10px 30px rgba(0,0,0,.15)',
          margin: isDesktop ? 0 : '24px auto',
          display: 'block',
          transition: 'width .15s ease',
        }}
      />
    </>
  );
}
