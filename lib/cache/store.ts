import { getEnv } from "../env";
import { createLruCache } from "./lru";
import { createRedisCache } from "./redis";

export type CacheDriver = "redis" | "lru";

export type CacheSetOptions = {
  group?: string;
  ttlSeconds?: number;
};

export type ObjectCache = {
  readonly driver: CacheDriver;
  get<T>(key: string, group?: string): Promise<T | null>;
  set<T>(key: string, value: T, options?: CacheSetOptions): Promise<void>;
  del(key: string, group?: string): Promise<void>;
  flushGroup(group: string): Promise<void>;
  close(): Promise<void>;
};

export type CacheOptions = {
  redisUrl?: string | null;
  lruMax?: number;
  defaultTtlSeconds?: number;
};

const globalStore = globalThis as typeof globalThis & {
  __nextpressCache?: ObjectCache;
};

export async function createObjectCache(options: CacheOptions = {}): Promise<ObjectCache> {
  const env = getEnv();
  const lruMax = options.lruMax ?? env.cacheLruMax;
  const defaultTtlSeconds = options.defaultTtlSeconds ?? env.cacheDefaultTtl;
  const redisUrl = options.redisUrl === undefined ? env.redisUrl : options.redisUrl;

  if (!redisUrl) return createLruCache(lruMax, defaultTtlSeconds);

  const redis = await createRedisCache(redisUrl, lruMax, defaultTtlSeconds);
  if (redis) return redis;

  console.warn("[nextpress] Redis 连不上，对象缓存改用 LRU。");
  return createLruCache(lruMax, defaultTtlSeconds);
}

export async function getCache() {
  if (!globalStore.__nextpressCache) {
    globalStore.__nextpressCache = await createObjectCache();
  }
  return globalStore.__nextpressCache;
}

export async function closeCache() {
  const cache = globalStore.__nextpressCache;
  globalStore.__nextpressCache = undefined;
  await cache?.close();
}
