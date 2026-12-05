import { Request, Response, NextFunction } from 'express';
import { sendError } from '../utils/apiResponse';

/**
 * Recursively sanitize incoming values against NoSQL operator injection
 * (`$` prefix keys, dotted keys) and basic XSS script payloads.
 */
function sanitizeValue(val: unknown): unknown {
  if (typeof val === 'string') {
    return val
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
      .replace(/javascript:/gi, '');
  }

  if (Array.isArray(val)) {
    return val.map(sanitizeValue);
  }

  if (val && typeof val === 'object' && !(val instanceof Date) && !Buffer.isBuffer(val)) {
    const cleaned: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(val as Record<string, unknown>)) {
      if (key.startsWith('$') || key.includes('.')) {
        // Drop potentially malicious MongoDB operator / dot-notation keys
        continue;
      }
      cleaned[key] = sanitizeValue(entry);
    }
    return cleaned;
  }

  return val;
}

export const sanitizeRequest = (req: Request, _res: Response, next: NextFunction): void => {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeValue(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    const cleanedQuery = sanitizeValue(req.query) as Record<string, any>;
    for (const key of Object.keys(req.query)) {
      if (!(key in cleanedQuery)) {
        delete (req.query as Record<string, any>)[key];
      } else {
        (req.query as Record<string, any>)[key] = cleanedQuery[key];
      }
    }
  }
  if (req.params && typeof req.params === 'object') {
    for (const [k, v] of Object.entries(req.params)) {
      if (typeof v === 'string') {
        req.params[k] = String(sanitizeValue(v));
      }
    }
  }
  next();
};

interface RateLimitOptions {
  windowMs: number;
  max: number;
  message?: string;
}

/**
 * In-memory sliding window rate limiter with standard X-RateLimit headers.
 */
export const createRateLimiter = (options: RateLimitOptions) => {
  const hits = new Map<string, { count: number; resetAt: number }>();

  return (req: Request, res: Response, next: NextFunction): void => {
    if (process.env.DISABLE_RATE_LIMIT === 'true') {
      next();
      return;
    }

    const now = Date.now();
    const clientIp =
      (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
      req.ip ||
      req.socket?.remoteAddress ||
      'unknown';

    const existing = hits.get(clientIp);
    if (!existing || now > existing.resetAt) {
      hits.set(clientIp, { count: 1, resetAt: now + options.windowMs });
      res.setHeader('X-RateLimit-Limit', String(options.max));
      res.setHeader('X-RateLimit-Remaining', String(Math.max(0, options.max - 1)));
      next();
      return;
    }

    existing.count += 1;
    const remaining = Math.max(0, options.max - existing.count);
    res.setHeader('X-RateLimit-Limit', String(options.max));
    res.setHeader('X-RateLimit-Remaining', String(remaining));

    if (existing.count > options.max) {
      const retryAfterSec = Math.ceil((existing.resetAt - now) / 1000);
      res.setHeader('Retry-After', String(retryAfterSec));
      sendError(
        res,
        options.message || 'Too many requests from this IP. Please try again shortly.',
        429,
        { retryAfterSeconds: retryAfterSec },
        'RATE_LIMIT_EXCEEDED'
      );
      return;
    }

    // Periodic cleanup when map grows large
    if (hits.size > 5000) {
      for (const [ip, record] of hits.entries()) {
        if (now > record.resetAt) hits.delete(ip);
      }
    }

    next();
  };
};
