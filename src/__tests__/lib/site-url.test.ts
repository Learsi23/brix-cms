import { describe, it, expect, vi, afterEach } from 'vitest';
import { siteUrl } from '@/lib/site-url';

afterEach(() => vi.unstubAllEnvs());

describe('siteUrl', () => {
  it.each([
    ['https://www.example.com/', 'https://www.example.com'],
    ['http://localhost:3000', undefined],
    ['', undefined],
    ['example.com', undefined],
    ['javascript:alert(1)', undefined],
  ])('%s gives %s', (value, expected) => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', '');
    vi.stubEnv('NEXT_PUBLIC_BASE_URL', value);
    expect(siteUrl()).toBe(expected);
  });
});
