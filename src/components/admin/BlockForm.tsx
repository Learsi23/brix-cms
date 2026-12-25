'use client';

// ====================================================================
// BLOCK FORM — BRIX CMS
// ====================================================================
// Dynamically renders the edit form for a block based on field
// definitions from the block registry.
// ====================================================================

import { useEffect, useState } from 'react';
import type { BlockDefinition, FieldDefinition, BlockData } from '@/lib/blocks/types';
import { normalizeFields } from '@/lib/blocks';
import { DEFAULT_PALETTE } from '@/lib/theme';
import MediaPickerModal from './MediaPickerModal';

// ── Icon helper ────────────────────────────────────────────────────────────────
// Definitions store FA class names like 'fa-robot'.
// Render them as <i> tags; plain emoji/text falls through as-is.
function BlockIcon({ icon, className = '' }: { icon: string; className?: string }) {
  if (!icon) return <span className={className}>🟦</span>;
  // FontAwesome: 'fa-robot', 'fab fa-github', 'fas fa-star', etc.
  if (icon.includes('fa-')) {
    const cls = icon.startsWith('fa-') ? `fas ${icon}` : icon;
    return <i className={`${cls} ${className}`} aria-hidden="true" />;
  }
  return <span className={className}>{icon}</span>;
}

interface CategoryOption {
  id: string;
  name: string;
  slug: string;
}

interface ProductOption {
  id: string;
  name: string;
  price: number;
  categoryId?: string | null;
}

function ProductSelectInput({ value, onChange, initialCategoryId = '' }: { value: string; onChange: (val: string) => void; initialCategoryId?: string }) {
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [filterCat, setFilterCat] = useState(initialCategoryId);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch('/api/product').then(r => r.ok ? r.json() : []),
      fetch('/api/category').then(r => r.ok ? r.json() : []),
    ])
      .then(([prods, cats]) => { setProducts(prods); setCategories(cats); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  if (loading) return <p className="text-xs text-slate-400">Loading products...</p>;

  if (products.length === 0) return (
    <p className="text-xs text-amber-600">
      No products found. <a href="/admin/products" target="_blank" className="underline">Create products →</a>
    </p>
  );

  const filtered = filterCat ? products.filter(p => p.categoryId === filterCat) : products;

  return (
    <div className="space-y-2">
      {categories.length > 0 && (
        <select
          value={filterCat}
          onChange={e => setFilterCat(e.target.value)}
          className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white text-xs focus:outline-none focus:border-emerald-500"
        >
          <option value="">🏷️ All categories</option>
          {categories.map(c => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      )}
      <select
        value={value}
        onChange={e => onChange(e.target.value)}
        className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 text-sm focus:outline-none focus:border-emerald-500"
      >
        <option value="">— Select a product —</option>
        {filtered.map(p => (
          <option key={p.id} value={p.id}>
            {p.name} — ${p.price.toFixed(2)}
          </option>
        ))}
      </select>
    </div>
  );
}

function CategorySelectInput({ value, onChange }: { value: string; onChange: (val: string) => void }) {
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/category')
      .then(r => r.ok ? r.json() : [])
      .then((data: CategoryOption[]) => { setCategories(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  if (loading) return <p className="text-xs text-slate-400">Loading categories...</p>;

  if (categories.length === 0) return (
    <p className="text-xs text-amber-600">
      No categories found. <a href="/admin/products" target="_blank" className="underline">Create categories →</a>
    </p>
  );

  return (
    <select
      value={value}
      onChange={e => onChange(e.target.value)}
      className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 text-sm focus:outline-none focus:border-emerald-500"
    >
      <option value="">— All categories —</option>
      {categories.map(c => (
        <option key={c.id} value={c.id}>{c.name}</option>
      ))}
    </select>
  );
}

interface BlockFormProps {
  definition: BlockDefinition;
  data: BlockData;
  onChange: (data: BlockData) => void;
  pageContext?: { title: string; description?: string };
  /** Quick-pick swatches for color fields — from the site's Theme settings. */
  palette?: string[];
}

function FieldInput({
  field,
  value,
  onChange,
  blockData,
  palette = DEFAULT_PALETTE,
}: {
  field: FieldDefinition;
  value: string;
  onChange: (val: string) => void;
  blockData?: BlockData;
  palette?: string[];
}) {
  const base = 'w-full px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 text-sm focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-colors';

  switch (field.type) {
    // ── Text / string inputs ─────────────────────────────────────────────────
    case 'string':
    case 'text':    // alias used in fieldsArray definitions
    case 'url':
      return (
        <input
          type={field.type === 'url' ? 'url' : 'text'}
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={field.placeholder}
          className={base}
        />
      );

    // ── Multi-line text ──────────────────────────────────────────────────────
    case 'textarea':
    case 'richtext': // alias
      return (
        <textarea
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={field.placeholder}
          rows={4}
          className={`${base} resize-y font-mono text-xs`}
        />
      );

    case 'markdown':
      return (
        <textarea
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={field.placeholder || '# Title\n\nWrite here in **Markdown**...'}
          rows={8}
          className={`${base} resize-y font-mono text-xs`}
        />
      );

    // ── Colour picker ────────────────────────────────────────────────────────
    case 'color':
      return (
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <input
              type="color"
              value={/^#[0-9A-Fa-f]{6}$/.test(value) ? value : '#000000'}
              onChange={e => onChange(e.target.value)}
              className="h-9 w-14 rounded border border-slate-200 cursor-pointer p-0.5 bg-white"
            />
            <input
              type="text"
              value={value}
              onChange={e => onChange(e.target.value)}
              placeholder="#000000 or transparent"
              className="flex-1 px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 text-sm font-mono focus:outline-none focus:border-emerald-500"
            />
          </div>
          {/* Quick-pick theme swatches — round with a selection ring */}
          <div className="flex flex-wrap items-center gap-2">
            {palette.map(sw => {
              const on = value?.toLowerCase() === sw.toLowerCase();
              return (
                <button
                  key={sw}
                  type="button"
                  title={sw}
                  aria-label={`Use color ${sw}`}
                  onClick={() => onChange(sw)}
                  className="w-6 h-6 rounded-full border border-slate-200 transition-transform hover:scale-110"
                  style={{ backgroundColor: sw, boxShadow: on ? '0 0 0 2px #fff, 0 0 0 4px #1e293b' : undefined }}
                />
              );
            })}
          </div>
        </div>
      );

    // ── Image picker ─────────────────────────────────────────────────────────
    case 'image': {
      const [showPicker, setShowPicker] = useState(false);
      return (
        <div className="space-y-2">
          {value && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={value} alt="preview" className="h-24 rounded-lg border border-slate-200 object-cover" />
          )}
          <div className="flex gap-2">
            <input
              type="text"
              value={value}
              onChange={e => onChange(e.target.value)}
              placeholder="/uploads/image.jpg"
              className={`${base} font-mono text-xs`}
            />
            <button
              type="button"
              onClick={() => setShowPicker(true)}
              className="shrink-0 px-3 py-2 bg-emerald-500 text-white text-xs font-bold rounded-lg hover:bg-emerald-600 transition-colors"
            >
              📁 Select
            </button>
          </div>
          {showPicker && (
            <MediaPickerModal
              onSelect={onChange}
              onClose={() => setShowPicker(false)}
            />
          )}
        </div>
      );
    }

    // ── Select dropdown ──────────────────────────────────────────────────────
    case 'select':
      return (
        <select value={value} onChange={e => onChange(e.target.value)} className={base}>
          {field.options?.map(opt => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      );

    // ── Boolean toggle ───────────────────────────────────────────────────────
    case 'bool':
    case 'boolean': // alias
      return (
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={value === 'true'}
            onChange={e => onChange(e.target.checked ? 'true' : 'false')}
            className="w-4 h-4 rounded accent-emerald-600"
          />
          <span className="text-sm text-slate-600">{field.description || 'Enabled'}</span>
        </label>
      );

    // ── Number ───────────────────────────────────────────────────────────────
    case 'number':
      return (
        <input
          type="number"
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={field.placeholder}
          className={base}
        />
      );

    // ── Dynamic selectors ────────────────────────────────────────────────────
    case 'product-select':
      return <ProductSelectInput value={value} onChange={onChange} initialCategoryId={blockData?.['CategoryId']?.Value ?? ''} />;

    case 'category-select':
      return <CategorySelectInput value={value} onChange={onChange} />;

    default:
      return null;
  }
}

export default function BlockForm({ definition, data, onChange, pageContext, palette }: BlockFormProps) {
  // Normalise: handles both `fields` (object) and `fieldsArray` (array) formats.
  const fields = normalizeFields(definition);

  const [filling, setFilling] = useState(false);
  const [fillError, setFillError] = useState<string | null>(null);
  const [previousData, setPreviousData] = useState<BlockData | null>(null);

  function handleFieldChange(fieldName: string, val: string) {
    onChange({
      ...data,
      [fieldName]: { ...(data[fieldName] ?? {}), Value: val },
    });
  }

  async function handleFillWithAI() {
    setFilling(true);
    setFillError(null);
    try {
      const fieldList = Object.entries(fields).map(([name, field]) => ({
        name,
        type: field.type,
        title: field.title,
        placeholder: field.placeholder,
        description: field.description,
        options: field.options,
      }));
      const currentData: Record<string, string> = {};
      for (const [name] of Object.entries(fields)) {
        currentData[name] = data[name]?.Value ?? '';
      }

      const res = await fetch('/api/ai/fill-block', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          blockType: definition.type,
          blockName: definition.name,
          blockDescription: definition.description,
          fields: fieldList,
          currentData,
          pageContext,
        }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'AI fill failed');

      const snapshot = data;
      const next: BlockData = { ...data };
      for (const [name, value] of Object.entries(result.values as Record<string, string>)) {
        next[name] = { ...(data[name] ?? {}), Value: value };
      }
      setPreviousData(snapshot);
      onChange(next);
    } catch (err) {
      setFillError(err instanceof Error ? err.message : 'AI fill failed');
    } finally {
      setFilling(false);
    }
  }

  function handleRevert() {
    if (previousData) onChange(previousData);
    setPreviousData(null);
  }

  return (
    <div className="space-y-4">
      {/* Block header */}
      <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
        <span className="w-7 h-7 flex items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 text-sm">
          <BlockIcon icon={definition.icon} />
        </span>
        <h3 className="font-bold text-slate-800 text-sm">{definition.name}</h3>
        <span className="text-xs text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">{definition.category}</span>
        <button
          type="button"
          onClick={handleFillWithAI}
          disabled={filling}
          className="ml-auto shrink-0 px-3 py-1.5 text-xs font-bold rounded-lg bg-indigo-50 text-indigo-600 hover:bg-indigo-100 disabled:opacity-50 transition-colors"
        >
          {filling ? '✨ Thinking…' : '✨ Fill with AI'}
        </button>
      </div>

      {previousData && (
        <div className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg bg-indigo-50 border border-indigo-100 text-xs">
          <span className="text-indigo-700 font-medium">✨ Filled with AI</span>
          <button type="button" onClick={handleRevert} className="text-indigo-600 font-bold hover:underline">
            Revert
          </button>
        </div>
      )}

      {fillError && (
        <p className="text-xs text-red-500">{fillError}</p>
      )}

      {/* Field list */}
      {Object.entries(fields).map(([fieldName, field]) => (
        <div key={fieldName} className="space-y-1.5">
          <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider">
            {field.title}
          </label>
          {field.description && (
            <p className="text-xs text-slate-400">{field.description}</p>
          )}
          <FieldInput
            field={field}
            value={data[fieldName]?.Value ?? field.defaultValue ?? ''}
            onChange={val => handleFieldChange(fieldName, val)}
            blockData={data}
            palette={palette}
          />
        </div>
      ))}
    </div>
  );
}
