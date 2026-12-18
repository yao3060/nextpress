import { LRUCache } from "lru-cache";
import type { ObjectCache } from "./store";

export function createLruCache(max: number, defaultTtlSeconds: number): ObjectCache {
  const cache = new LRUCache<string, string>({ max });
  return {
    driver: "lru",
    async get(key, group = "default") {
      const raw = cache.get(storageKey(group, key));
      if (raw === undefined) return null;
      return parseValue(raw);
    },
    async set(key, value, options = {}) {
      const ttlSeconds = options.ttlSeconds ?? defaultTtlSeconds;
      cache.set(storageKey(options.group ?? "default", key), JSON.stringify(value), {
        ttl: ttlSeconds * 1000,
      });
    },
    async del(key, group = "default") {
      cache.delete(storageKey(group, key));
    },
    async flushGroup(group) {
      const prefix = `nextpress:${group}:`;
      for (const key of cache.keys()) {
        if (key.startsWith(prefix)) cache.delete(key);
      }
    },
    async close() {},
  };
}

export function storageKey(group: string, key: string) {
  return `nextpress:${group}:${key}`;
}

export function parseValue<T>(raw: string): T | null {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}
