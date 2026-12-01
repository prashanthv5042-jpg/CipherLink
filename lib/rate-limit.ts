/**
 * Basic sliding-window in-memory rate limiter.
 *
 * Deployment note for beginners:
 * In-memory rate limiting works well on a single Node.js server instance (such as local dev
 * or a single container). In multi-instance or serverless deployments (e.g. Vercel), each
 * function instance keeps its own memory, so attackers can exceed limits across instances.
 * For production serverless apps, back rate limits with Redis (e.g. Upstash Ratelimit).
 */

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

const globalForRateLimit = globalThis as unknown as {
  cipherlinkRateLimitStore?: Map<string, RateLimitBucket>;
};

const store =
  globalForRateLimit.cipherlinkRateLimitStore ??
  new Map<string, RateLimitBucket>();

if (!globalForRateLimit.cipherlinkRateLimitStore) {
  globalForRateLimit.cipherlinkRateLimitStore = store;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export function checkRateLimit(
  key: string,
  maxRequests = 40,
  windowMs = 60_000
): RateLimitResult {
  const now = Date.now();

  // Periodically prune expired buckets to avoid unbounded memory growth
  if (store.size > 500) {
    for (const [k, bucket] of store.entries()) {
      if (bucket.resetAt <= now) {
        store.delete(k);
      }
    }
  }

  const existing = store.get(key);
  if (!existing || existing.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return {
      allowed: true,
      remaining: maxRequests - 1,
      retryAfterSeconds: Math.ceil(windowMs / 1000),
    };
  }

  if (existing.count >= maxRequests) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - existing.count),
    retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
  };
}

export function getClientIp(headers: Headers): string {
  const forwardedFor = headers.get("x-forwarded-for");
  if (forwardedFor) {
    return forwardedFor.split(",")[0].trim() || "unknown";
  }
  return headers.get("x-real-ip") ?? "local";
}
