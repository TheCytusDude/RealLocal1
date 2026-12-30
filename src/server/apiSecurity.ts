import crypto from 'node:crypto';

export interface CronAuthResult {
  ok: boolean;
  status: 200 | 401 | 503;
  error?: string;
}

/**
 * Fail-closed, constant-time Bearer token check for protected sync/cron endpoints.
 * Returns 503 when CRON_SECRET is unset (never fails open) and 401 on mismatch.
 */
export function verifyCronAuthorization(
  authHeader: string | null | undefined,
  cronSecret: string | null | undefined
): CronAuthResult {
  const secret = (cronSecret || '').trim();
  if (!secret) {
    return {
      ok: false,
      status: 503,
      error: 'Sync trigger authorization is not configured on this server.'
    };
  }

  const provided = (authHeader || '').trim();
  const expected = `Bearer ${secret}`;
  const providedBuf = Buffer.from(provided, 'utf8');
  const expectedBuf = Buffer.from(expected, 'utf8');

  if (
    providedBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(providedBuf, expectedBuf)
  ) {
    return {
      ok: false,
      status: 401,
      error: 'Unauthorized sync trigger.'
    };
  }

  return { ok: true, status: 200 };
}

export function extractClientIp(
  headers:
    | Headers
    | Record<string, string | string[] | undefined>,
  fallbackIp?: string | null
): string {
  const readHeader = (name: string): string => {
    if (typeof (headers as Headers).get === 'function') {
      return ((headers as Headers).get(name) || '').trim();
    }
    const map = headers as Record<string, string | string[] | undefined>;
    const raw = map[name] ?? map[name.toLowerCase()];
    if (Array.isArray(raw)) return String(raw[0] || '').trim();
    return typeof raw === 'string' ? raw.trim() : '';
  };

  const vercelFwd = readHeader('x-vercel-forwarded-for');
  if (vercelFwd) return vercelFwd.split(',')[0].trim();

  const realIp = readHeader('x-real-ip');
  if (realIp) return realIp;

  const fwd = readHeader('x-forwarded-for');
  if (fwd) return fwd.split(',')[0].trim();

  return (fallbackIp || '').trim() || 'unknown';
}

export interface RateLimitCheckResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  retryAfterSec: number;
}

/**
 * Lightweight bounded in-memory sliding-window rate limiter.
 * Works alongside Vercel Firewall WAF rules for defense-in-depth on local Express and serverless instances.
 */
export function createSlidingWindowRateLimiter(options: {
  limit: number;
  windowMs: number;
  maxTrackedKeys?: number;
}) {
  const limit = Math.max(1, Math.floor(options.limit));
  const windowMs = Math.max(1000, Math.floor(options.windowMs));
  const maxTrackedKeys = Math.max(50, Math.floor(options.maxTrackedKeys ?? 1000));
  const buckets = new Map<string, number[]>();

  return {
    check(key: string, nowMs: number = Date.now()): RateLimitCheckResult {
      const normalizedKey = (key || 'unknown').slice(0, 128);
      const cutoff = nowMs - windowMs;

      // Bound memory growth under distributed IP spray
      if (buckets.size >= maxTrackedKeys && !buckets.has(normalizedKey)) {
        for (const [k, stamps] of buckets.entries()) {
          const fresh = stamps.filter((ts) => ts > cutoff);
          if (fresh.length === 0) {
            buckets.delete(k);
          } else {
            buckets.set(k, fresh);
          }
          if (buckets.size < maxTrackedKeys) break;
        }
        if (buckets.size >= maxTrackedKeys) {
          const oldestKey = buckets.keys().next().value;
          if (oldestKey !== undefined) buckets.delete(oldestKey);
        }
      }

      const existing = (buckets.get(normalizedKey) || []).filter((ts) => ts > cutoff);
      if (existing.length >= limit) {
        const oldestActive = existing[0] ?? nowMs;
        const retryAfterMs = Math.max(1000, oldestActive + windowMs - nowMs);
        buckets.set(normalizedKey, existing);
        return {
          allowed: false,
          limit,
          remaining: 0,
          retryAfterSec: Math.ceil(retryAfterMs / 1000)
        };
      }

      existing.push(nowMs);
      buckets.set(normalizedKey, existing);
      return {
        allowed: true,
        limit,
        remaining: Math.max(0, limit - existing.length),
        retryAfterSec: 0
      };
    },
    reset() {
      buckets.clear();
    }
  };
}

export const scrapeGmapsRateLimiter = createSlidingWindowRateLimiter({
  limit: 15,
  windowMs: 60_000,
  maxTrackedKeys: 1000
});
