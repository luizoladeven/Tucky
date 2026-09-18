import { Request, Response, NextFunction } from 'express';

interface RateLimitRecord {
  count: number;
  resetAt: number;
}

const adminReadLimits = new Map<string, RateLimitRecord>();
const adminWriteLimits = new Map<string, RateLimitRecord>();

// Cleanup stale rate limit records every 2 minutes
setInterval(() => {
  const now = Date.now();
  for (const [key, record] of adminReadLimits.entries()) {
    if (now > record.resetAt) {
      adminReadLimits.delete(key);
    }
  }
  for (const [key, record] of adminWriteLimits.entries()) {
    if (now > record.resetAt) {
      adminWriteLimits.delete(key);
    }
  }
}, 2 * 60 * 1000).unref();

export interface AdminRateLimitOptions {
  windowMs?: number;
  maxRequests?: number;
}

/**
 * Creates rate limiter middleware specifically for administrative APIs.
 * Distinguishes read (GET) vs mutative operations (POST, PATCH, DELETE).
 *
 * Defaults:
 * - Read: 120 requests / 60 seconds
 * - Mutative: 30 requests / 60 seconds
 */
export function adminRateLimiter(options?: {
  readWindowMs?: number;
  readMax?: number;
  writeWindowMs?: number;
  writeMax?: number;
}) {
  const readWindowMs = options?.readWindowMs ?? 60 * 1000;
  const readMax = options?.readMax ?? 120;
  const writeWindowMs = options?.writeWindowMs ?? 60 * 1000;
  const writeMax = options?.writeMax ?? 30;

  return (req: Request, res: Response, next: NextFunction) => {
    const isMutative = req.method === 'POST' || req.method === 'PATCH' || req.method === 'DELETE' || req.method === 'PUT';
    const store = isMutative ? adminWriteLimits : adminReadLimits;
    const windowMs = isMutative ? writeWindowMs : readWindowMs;
    const max = isMutative ? writeMax : readMax;

    // Key by authenticated admin user id if available, fallback to client IP
    const identifier = req.user?.id ? `user:${req.user.id}` : `ip:${req.ip || req.socket.remoteAddress || 'unknown'}`;
    const now = Date.now();

    let record = store.get(identifier);
    if (!record || now > record.resetAt) {
      record = { count: 1, resetAt: now + windowMs };
      store.set(identifier, record);
    } else {
      record.count += 1;
    }

    const remaining = Math.max(0, max - record.count);
    const retryAfterSeconds = Math.ceil((record.resetAt - now) / 1000);

    res.setHeader('X-RateLimit-Limit', max);
    res.setHeader('X-RateLimit-Remaining', remaining);
    res.setHeader('X-RateLimit-Reset', Math.ceil(record.resetAt / 1000));

    if (record.count > max) {
      res.setHeader('Retry-After', retryAfterSeconds);
      return res.status(429).json({
        error: `Muitas requisições: Limite administrativo excedido (${isMutative ? 'operações mutativas' : 'consultas'}). Aguarde ${retryAfterSeconds}s.`,
        code: 'ADMIN_RATE_LIMIT_EXCEEDED',
        retryAfter: retryAfterSeconds,
      });
    }

    next();
  };
}
