import { Request, Response, NextFunction } from "express";
import rateLimit, { type IncrementResponse, type Store } from "express-rate-limit";
import { Types } from "mongoose";
import { env } from "../config/env";
import { getRedisClient } from "../config/redis";
import { Errors } from "../utils/errors";

/**
 * Strips MongoDB operator keys ($..., keys containing dots) to block NoSQL injection,
 * and strips inline <script> payloads from plain strings.
 */
function sanitizeValue(value: unknown): unknown {
  if (typeof value === "string") {
    return value.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "").trim();
  }
  if (Array.isArray(value)) {
    return value.map(sanitizeValue);
  }
  if (value && typeof value === "object") {
    const clean: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (k.startsWith("$") || k.includes(".")) continue;
      clean[k] = sanitizeValue(v);
    }
    return clean;
  }
  return value;
}

export function sanitizeInputs(req: Request, _res: Response, next: NextFunction) {
  if (req.body && typeof req.body === "object" && !Buffer.isBuffer(req.body)) {
    req.body = sanitizeValue(req.body);
  }
  if (req.query && typeof req.query === "object") {
    for (const [k, v] of Object.entries(req.query)) {
      if (k.startsWith("$") || k.includes(".")) {
        delete req.query[k];
      } else if (typeof v === "string") {
        req.query[k] = sanitizeValue(v) as string;
      }
    }
  }
  return next();
}

export function validateObjectIdParam(paramName = "id") {
  return (req: Request, _res: Response, next: NextFunction) => {
    const val = String(req.params[paramName] ?? "");
    if (!Types.ObjectId.isValid(val)) {
      return next(Errors.badRequest(`Invalid identifier for ${paramName}`));
    }
    return next();
  };
}

/**
 * Distributed Redis-backed rate limit store with seamless in-memory fallback
 * when REDIS_URL is not configured locally.
 */
class DistributedRateLimitStore implements Store {
  public prefix: string;
  private windowMs = 60_000;
  private localHits = new Map<string, { hits: number; resetAt: number }>();

  constructor(prefix: string) {
    this.prefix = prefix;
  }

  init(options: { windowMs: number }) {
    this.windowMs = options.windowMs;
  }

  async increment(key: string): Promise<IncrementResponse> {
    const redis = getRedisClient();
    const namespaced = `rl:${this.prefix}:${key}`;
    if (redis) {
      try {
        const totalHits = await redis.incr(namespaced);
        if (totalHits === 1) {
          await redis.pexpire(namespaced, this.windowMs);
        }
        const ttl = await redis.pttl(namespaced);
        return {
          totalHits,
          resetTime: new Date(Date.now() + Math.max(ttl, 1000)),
        };
      } catch {
        // Fallback to local memory
      }
    }

    const now = Date.now();
    const existing = this.localHits.get(namespaced);
    if (!existing || existing.resetAt <= now) {
      const resetAt = now + this.windowMs;
      this.localHits.set(namespaced, { hits: 1, resetAt });
      return { totalHits: 1, resetTime: new Date(resetAt) };
    }
    existing.hits += 1;
    return { totalHits: existing.hits, resetTime: new Date(existing.resetAt) };
  }

  async decrement(key: string): Promise<void> {
    const redis = getRedisClient();
    const namespaced = `rl:${this.prefix}:${key}`;
    if (redis) {
      await redis.decr(namespaced).catch(() => undefined);
      return;
    }
    const existing = this.localHits.get(namespaced);
    if (existing && existing.hits > 0) existing.hits -= 1;
  }

  async resetKey(key: string): Promise<void> {
    const redis = getRedisClient();
    const namespaced = `rl:${this.prefix}:${key}`;
    if (redis) {
      await redis.del(namespaced).catch(() => undefined);
    }
    this.localHits.delete(namespaced);
  }
}

export const apiRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: env.isTest ? 1000 : 180,
  store: new DistributedRateLimitStore("api"),
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { success: false, error: { code: "RATE_LIMITED", message: "Too many requests. Please slow down." } },
});

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.isTest ? 200 : 25,
  store: new DistributedRateLimitStore("auth"),
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { success: false, error: { code: "RATE_LIMITED", message: "Too many auth attempts. Try again later." } },
});

export const couponRateLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: env.isTest ? 200 : 15,
  store: new DistributedRateLimitStore("coupon"),
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { success: false, error: { code: "COUPON_RATE_LIMITED", message: "Too many coupon attempts. Please wait a few minutes." } },
});

export const orderRateLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: env.isTest ? 200 : 20,
  store: new DistributedRateLimitStore("order"),
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { success: false, error: { code: "ORDER_RATE_LIMITED", message: "Too many checkout requests. Please try again shortly." } },
});
