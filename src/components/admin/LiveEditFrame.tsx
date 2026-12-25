'use client';

// Live edit — equivalent to the liveEditFrame wiring in BrixCMS.Open's Edit.cshtml.
// Embeds the same bare-content iframe used by the device-preview toggle
// (/preview/[id], see the device-preview-toggle work) and, once it loads,
// wires up double-click-to-edit on any element the block renderer has marked
// with data-editable-field/data-block-id. Saves happen in the background via
// PATCH /api/blocks/:id — no full-page reload, no separate save button.
import { useEffect, useRef, useState } from 'react';

async function saveInlineEdit(blockId: string | null, field: string | null, value: string) {
  if (!blockId || !field) return;
  try {
    await fetch(`/api/blocks/${blockId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ field, value }),
    });
  } catch {
    alert('Could not save — check your connection');
  }
}

function wireLiveEdit(frame: HTMLIFrameElement) {
  const doc = frame.contentDocument;
  if (!doc) return;
  // Guard against wiring twice (e.g. readyState check + a late 'load' both firing).
  if (doc.documentElement.dataset.brixLiveEditWired === '1') return;
  doc.documentElement.dataset.brixLiveEditWired = '1';

  const style = doc.createElement('style');
  style.textContent = `
    [data-editable-field] { cursor: text; outline-offset: 3px; transition: outline .15s, background-color .15s; border-radius: 4px; }
    [data-editable-field]:hover { outline: 2px dashed #818cf8; background-color: rgba(99,102,241,0.06); }
    [data-editable-field].brix-editing { outline: 2px solid #6366f1 !important; background-color: rgba(99,102,241,0.08); cursor: text; }
  `;
  doc.head.appendChild(style);

  doc.querySelectorAll<HTMLElement>('[data-editable-field]').forEach(el => {
    el.title = 'Double-click to edit';

    // Some blocks (e.g. CardBlock, HeroBlock's button) wrap their content in an
    // <a> — a plain click would otherwise navigate away before dblclick registers.
    el.addEventListener('click', e => {
      e.preventDefault();
      e.stopPropagation();
    });

    el.addEventListener('dblclick', e => {
      e.preventDefault();
      el.dataset.original = el.innerText;
      el.setAttribute('contenteditable', 'plaintext-only');
      el.classList.add('brix-editing');
      el.focus();
      const sel = doc.getSelection();
      sel?.selectAllChildren(el);
    });

    el.addEventListener('keydown', e => {
      if (el.getAttribute('contenteditable') !== 'plaintext-only') return;
      if (e.key === 'Escape') {
        e.preventDefault();
        el.innerText = el.dataset.original || '';
        el.blur();
      } else if (e.key === 'Enter' && el.dataset.multiline !== '1') {
        e.preventDefault();
        el.blur();
      }
    });

    el.addEventListener('blur', () => {
      if (el.getAttribute('contenteditable') !== 'plaintext-only') return;
      el.removeAttribute('contenteditable');
      el.classList.remove('brix-editing');
      const newText = el.innerText.trim();
      if (newText === (el.dataset.original || '').trim()) return; // no change — skip the save round-trip
      saveInlineEdit(el.getAttribute('data-block-id'), el.getAttribute('data-editable-field'), newText);
    });
  });
}

export default function LiveEditFrame({ pageId }: { pageId: string }) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame || !open) return;

    const onLoad = () => wireLiveEdit(frame);
    // The iframe may finish loading before this effect runs (fast/cached response) —
    // in that case 'load' has already fired and would never come again.
    if (frame.contentDocument?.readyState === 'complete') onLoad();
    frame.addEventListener('load', onLoad);
    return () => frame.removeEventListener('load', onLoad);
  }, [open]);

  return (
    <div className="bg-white rounded-2xl mb-8 border border-gray-100 shadow-sm overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center gap-2 px-6 py-4 text-left hover:bg-gray-50 transition"
      >
        <i className="fas fa-pen-to-square text-indigo-500" />
        <h3 className="text-sm font-bold text-gray-800 flex-1">Live edit — double-click any highlighted text on the page</h3>
        <i className={`fas fa-chevron-down text-gray-400 text-xs transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="border-t border-gray-100">
          <iframe
            ref={frameRef}
            src={`/preview/${pageId}`}
            title="Live edit"
            style={{ width: '100%', height: '70vh', border: 0, display: 'block' }}
          />
        </div>
      )}
    </div>
  );
}
