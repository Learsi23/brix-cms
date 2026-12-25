'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function RestoreButton({ pageId, versionId }: { pageId: string; versionId: string }) {
  const router = useRouter();
  const [restoring, setRestoring] = useState(false);

  async function restore() {
    if (!confirm('Restore the page to this version? Your current version will be saved first, so this can be undone.')) return;

    setRestoring(true);
    try {
      const res = await fetch(`/api/pages/${pageId}/versions/${versionId}/restore`, { method: 'POST' });
      const result = await res.json();
      if (result.success) {
        router.push(`/admin/pages/${pageId}/edit`);
        router.refresh();
      } else {
        alert('❌ Could not restore: ' + (result.error ?? 'Unknown error'));
        setRestoring(false);
      }
    } catch (e) {
      alert('❌ Network error: ' + (e as Error).message);
      setRestoring(false);
    }
  }

  return (
    <button
      onClick={restore}
      disabled={restoring}
      className="bg-violet-600 hover:bg-violet-700 disabled:opacity-60 text-white px-4 py-2 rounded-lg text-sm font-bold transition"
    >
      {restoring ? 'Restoring...' : 'Restore'}
    </button>
  );
}
