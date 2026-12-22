const buckets = new Map<string, number[]>();

/** Simple in-memory sliding-window limiter. Good for one instance; use Redis behind multiple instances. */
export function rateLimit(key: string, limit: number, windowMs: number): { ok: boolean; retryAfterSec: number } {
  const now = Date.now();
  const cutoff = now - windowMs;
  if (buckets.size > 5000) {
    for (const [k, list] of buckets) {
      if (list.length === 0 || list[list.length - 1] < cutoff) buckets.delete(k);
    }
  }
  const list = (buckets.get(key) ?? []).filter((t) => t > cutoff);
  if (list.length >= limit) {
    const retryAfterSec = Math.max(1, Math.ceil((list[0] + windowMs - now) / 1000));
    buckets.set(key, list);
    return { ok: false, retryAfterSec };
  }
  list.push(now);
  buckets.set(key, list);
  return { ok: true, retryAfterSec: 0 };
}

export function clientIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return req.headers.get('x-real-ip') || 'local';
}
