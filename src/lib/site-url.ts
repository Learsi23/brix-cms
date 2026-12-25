// Public address of the site, for canonical links and social previews.
// Undefined until the owner sets it: a wrong address would tell search engines
// that the real page lives somewhere else.
export function siteUrl(): string | undefined {
  const value = (process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_BASE_URL || '').trim().replace(/\/+$/, '');
  try {
    const { protocol, hostname } = new URL(value);
    const local = hostname === 'localhost' || hostname === '127.0.0.1';
    return /^https?:$/.test(protocol) && !local ? value : undefined;
  } catch {
    return undefined;
  }
}
