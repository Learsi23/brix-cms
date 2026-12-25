'use client';

import { useEffect, useState } from 'react';
import { DEFAULT_THEME, FONT_OPTIONS, type ThemeConfig } from '@/lib/theme';

export default function ThemeSettingsPage() {
  const [theme, setTheme] = useState<ThemeConfig>(DEFAULT_THEME);
  const [newSwatch, setNewSwatch] = useState('#000000');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch('/api/config?key=theme').then(async res => {
      if (res.ok) {
        const data = await res.json();
        if (data.value) setTheme({ ...DEFAULT_THEME, ...data.value });
      }
    });
  }, []);

  function updateSwatch(index: number, value: string) {
    setTheme(prev => ({ ...prev, palette: prev.palette.map((c, i) => (i === index ? value : c)) }));
  }

  function removeSwatch(index: number) {
    setTheme(prev => ({ ...prev, palette: prev.palette.filter((_, i) => i !== index) }));
  }

  function addSwatch() {
    if (!/^#[0-9A-Fa-f]{6}$/.test(newSwatch)) return;
    setTheme(prev => ({ ...prev, palette: [...prev.palette, newSwatch] }));
  }

  async function handleSave() {
    setSaving(true);
    await fetch('/api/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: 'theme', value: theme }),
    });
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  }

  return (
    <div className="p-8 max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-black text-gray-900 mb-1">Theme</h1>
        <p className="text-gray-400 text-sm">Brand colors and typography, applied site-wide and in the block editor.</p>
      </div>

      {/* Color palette */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 bg-gradient-to-r from-slate-800 to-slate-900">
          <h2 className="font-black text-white text-sm">Color Palette</h2>
          <p className="text-slate-400 text-xs">Quick-pick swatches shown on every color field in the block editor.</p>
        </div>
        <div className="p-6 space-y-4">
          <div className="flex flex-wrap gap-3">
            {theme.palette.map((color, i) => (
              <div key={i} className="flex flex-col items-center gap-1.5">
                <input
                  type="color"
                  value={color}
                  onChange={e => updateSwatch(i, e.target.value)}
                  className="w-10 h-10 rounded-full border border-gray-200 cursor-pointer p-0"
                />
                <button
                  type="button"
                  onClick={() => removeSwatch(i)}
                  className="text-[10px] text-red-400 hover:text-red-600"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
          <div className="flex items-center gap-2 pt-2 border-t border-gray-100">
            <input
              type="color"
              value={newSwatch}
              onChange={e => setNewSwatch(e.target.value)}
              className="w-10 h-10 rounded-full border border-gray-200 cursor-pointer p-0"
            />
            <input
              type="text"
              value={newSwatch}
              onChange={e => setNewSwatch(e.target.value)}
              placeholder="#000000"
              className="flex-1 px-3 py-2 border border-gray-200 rounded-xl text-sm font-mono focus:outline-none focus:border-emerald-500"
            />
            <button
              type="button"
              onClick={addSwatch}
              className="px-4 py-2 bg-emerald-600 text-white text-sm font-bold rounded-xl hover:bg-emerald-500 transition-colors"
            >
              + Add
            </button>
          </div>
        </div>
      </div>

      {/* Typography */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 bg-gradient-to-r from-indigo-600 to-purple-600">
          <h2 className="font-black text-white text-sm">Typography</h2>
          <p className="text-indigo-100 text-xs">Body font used across the whole public site.</p>
        </div>
        <div className="p-6">
          <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">Font Family</label>
          <select
            value={theme.fontFamily}
            onChange={e => setTheme(prev => ({ ...prev, fontFamily: e.target.value as ThemeConfig['fontFamily'] }))}
            className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:border-indigo-500"
          >
            {FONT_OPTIONS.map(f => (
              <option key={f.value} value={f.value}>{f.label}</option>
            ))}
          </select>
        </div>
      </div>

      <button
        onClick={handleSave}
        disabled={saving}
        className="w-full py-4 bg-emerald-600 text-white font-black rounded-2xl hover:bg-emerald-500 disabled:opacity-50 text-sm uppercase tracking-wider shadow-lg shadow-emerald-200 transition-colors"
      >
        {saving ? 'Saving…' : saved ? '✅ Saved' : 'Save Theme'}
      </button>
    </div>
  );
}
