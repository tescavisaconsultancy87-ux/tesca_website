interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const store = new Map<string, CacheEntry<unknown>>();
const MAX_ENTRIES = 64;

/**
 * Tiny per-isolate in-memory TTL cache for public read-only SSR queries.
 * Keeps warm Cloudflare Workers isolates from repeating identical Supabase round-trips.
 */
export async function withSsrCache<T>(
  key: string,
  ttlMs: number,
  loader: () => PromiseLike<T>,
  shouldCache?: (value: T) => boolean
): Promise<T> {
  const now = Date.now();
  const hit = store.get(key) as CacheEntry<T> | undefined;
  if (hit && hit.expiresAt > now) {
    return hit.value;
  }

  const value = await loader();
  if (!shouldCache || shouldCache(value)) {
    if (store.size >= MAX_ENTRIES) {
      const oldestKey = store.keys().next().value;
      if (oldestKey !== undefined) store.delete(oldestKey);
    }
    store.set(key, { value, expiresAt: now + ttlMs });
  }
  return value;
}
