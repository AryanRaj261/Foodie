import Redis from "ioredis";
import { env } from "./env";
import { logger } from "./logger";

type CacheEntry = { value: string; expiresAt: number };
const memoryCache = new Map<string, CacheEntry>();
const MAX_MEM_ENTRIES = 500;

let redisClient: Redis | null = null;
let redisReady = false;

if (env.REDIS_URL && !env.isTest) {
  redisClient = new Redis(env.REDIS_URL, {
    maxRetriesPerRequest: 2,
    lazyConnect: true,
  });
  redisClient.on("ready", () => {
    redisReady = true;
    logger.info("Redis cache connected");
  });
  redisClient.on("error", (err) => {
    redisReady = false;
    logger.warn({ err: err.message }, "Redis unavailable, using in-memory cache fallback");
  });
  redisClient.connect().catch(() => {
    redisReady = false;
  });
}

export const cache = {
  async get<T>(key: string): Promise<T | null> {
    if (redisClient && redisReady) {
      try {
        const raw = await redisClient.get(key);
        return raw ? (JSON.parse(raw) as T) : null;
      } catch {
        // Fallback to memory cache.
      }
    }
    const entry = memoryCache.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      memoryCache.delete(key);
      return null;
    }
    // Refresh insertion order for true LRU eviction.
    memoryCache.delete(key);
    memoryCache.set(key, entry);
    return JSON.parse(entry.value) as T;
  },

  async set(key: string, value: unknown, ttlSeconds = 60): Promise<void> {
    const serialized = JSON.stringify(value);
    if (redisClient && redisReady) {
      try {
        await redisClient.set(key, serialized, "EX", ttlSeconds);
        return;
      } catch {
        // Fallback to memory cache.
      }
    }
    if (memoryCache.size >= MAX_MEM_ENTRIES) {
      const oldest = memoryCache.keys().next().value;
      if (oldest !== undefined) memoryCache.delete(oldest);
    }
    memoryCache.set(key, { value: serialized, expiresAt: Date.now() + ttlSeconds * 1000 });
  },

  async invalidatePrefix(prefix: string): Promise<void> {
    for (const key of memoryCache.keys()) {
      if (key.startsWith(prefix)) memoryCache.delete(key);
    }
    if (redisClient && redisReady) {
      try {
        const stream = redisClient.scanStream({ match: `${prefix}*`, count: 100 });
        const keysToDelete: string[] = [];
        await new Promise<void>((resolve, reject) => {
          stream.on("data", (batch: string[]) => {
            if (batch.length > 0) keysToDelete.push(...batch);
          });
          stream.on("end", () => resolve());
          stream.on("error", (err) => reject(err));
        });
        if (keysToDelete.length > 0) {
          for (let i = 0; i < keysToDelete.length; i += 100) {
            await redisClient.del(...keysToDelete.slice(i, i + 100));
          }
        }
      } catch {
        // Ignore Redis errors.
      }
    }
  },

  status(): "redis" | "memory-fallback" {
    return redisReady ? "redis" : "memory-fallback";
  },
};

export function getRedisClient(): Redis | null {
  return redisClient && redisReady ? redisClient : null;
}

export function isRedisReady(): boolean {
  return redisReady;
}
