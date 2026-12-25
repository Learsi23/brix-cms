import { prisma } from '@/lib/db';

// Curated list — avoids loading arbitrary external URLs from user input.
// value = Google Fonts family name (also the query param); stack = CSS fallback chain.
export const FONT_OPTIONS = [
  { value: 'system-ui', label: 'System default', stack: 'system-ui, -apple-system, sans-serif' },
  { value: 'Inter', label: 'Inter', stack: '"Inter", system-ui, sans-serif' },
  { value: 'Poppins', label: 'Poppins', stack: '"Poppins", system-ui, sans-serif' },
  { value: 'Roboto', label: 'Roboto', stack: '"Roboto", system-ui, sans-serif' },
  { value: 'Playfair Display', label: 'Playfair Display (serif)', stack: '"Playfair Display", Georgia, serif' },
  { value: 'Merriweather', label: 'Merriweather (serif)', stack: '"Merriweather", Georgia, serif' },
  { value: 'JetBrains Mono', label: 'JetBrains Mono (mono)', stack: '"JetBrains Mono", ui-monospace, monospace' },
] as const;

export type FontValue = (typeof FONT_OPTIONS)[number]['value'];

export interface ThemeConfig {
  /** Quick-pick swatches shown on every color field in the block editor. */
  palette: string[];
  /** Site-wide body font — must be one of FONT_OPTIONS. */
  fontFamily: FontValue;
}

export const DEFAULT_PALETTE = ['#5B6EF5', '#A5B4FC', '#22C55E', '#EF4444', '#F59E0B', '#EC4899', '#06B6D4', '#F0F0F5', '#9696A6'];

export const DEFAULT_THEME: ThemeConfig = {
  palette: DEFAULT_PALETTE,
  fontFamily: 'system-ui',
};

export function getFontStack(fontFamily: string): string {
  return FONT_OPTIONS.find(f => f.value === fontFamily)?.stack ?? DEFAULT_THEME.fontFamily;
}

/** Server-side helper — reads the 'theme' SiteConfig row, merged over the defaults. */
export async function getThemeConfig(): Promise<ThemeConfig> {
  try {
    const row = await prisma.siteConfig.findUnique({ where: { key: 'theme' } });
    if (!row) return DEFAULT_THEME;
    const parsed = JSON.parse(row.value);
    return {
      palette: Array.isArray(parsed.palette) && parsed.palette.length > 0 ? parsed.palette : DEFAULT_THEME.palette,
      fontFamily: FONT_OPTIONS.some(f => f.value === parsed.fontFamily) ? parsed.fontFamily : DEFAULT_THEME.fontFamily,
    };
  } catch {
    return DEFAULT_THEME;
  }
}
