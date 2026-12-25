// Small in-memory rate limiter. State lives in this process: it resets on
// restart and is not shared between instances, so a multi-instance or
// serverless deployment should also limit requests at its proxy/host.
import type { NextRequest } from 'next/server';

interface Bucket { count: number; resetAt: number }

const buckets = new Map<string, Bucket>();
const MAX_BUCKETS = 10_000;

function sweep(now: number) {
  for (const [key, bucket] of buckets) if (bucket.resetAt <= now) buckets.delete(key);
  // Still full of live buckets (a flood of distinct keys): drop the oldest.
  for (const key of buckets.keys()) {
    if (buckets.size < MAX_BUCKETS) break;
    buckets.delete(key);
  }
}

/** Counts one hit against `key`. Returns 0 when allowed, else seconds to wait. */
export function hit(key: string, limit: number, windowMs: number): number {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    if (buckets.size >= MAX_BUCKETS) sweep(now);
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return 0;
  }
  bucket.count++;
  return bucket.count > limit ? Math.ceil((bucket.resetAt - now) / 1000) : 0;
}

export function clearHits(key: string) {
  buckets.delete(key);
}

/** For tests. */
export function resetRateLimits() {
  buckets.clear();
}

/**
 * Best-effort visitor address. Proxies append to X-Forwarded-For, so only the
 * LAST entry was written by our own proxy (or by Next itself); earlier entries
 * can be invented by the visitor. Always pair a per-address limit with a
 * limit that does not depend on the address.
 */
export function clientAddress(req: NextRequest): string {
  const forwarded = req.headers.get('x-forwarded-for');
  return forwarded?.split(',').pop()?.trim() || 'unknown';
}
