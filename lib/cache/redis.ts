import Redis from "ioredis";
import { createLruCache, parseValue, storageKey } from "./lru";
import type { ObjectCache } from "./store";

export async function createRedisCache(
  redisUrl: string,
  lruMax: number,
  defaultTtlSeconds: number,
): Promise<ObjectCache | null> {
  const client = new Redis(redisUrl, {
    lazyConnect: true,
    connectTimeout: 2000,
    maxRetriesPerRequest: 0,
    enableOfflineQueue: false,
    retryStrategy: () => null,
  });
  client.on("error", () => {});
  try {
    await Promise.race([
      client.connect(),
      new Promise((_, reject) => {
        setTimeout(() => reject(new Error("Redis 连接超时")), 2500);
      }),
    ]);
    await client.ping();
  } catch {
    client.disconnect();
    return null;
  }

  const memory = createLruCache(lruMax, defaultTtlSeconds);
  let driver: ObjectCache["driver"] = "redis";

  const fail = (error: unknown) => {
    if (driver === "lru") return;
    driver = "lru";
    client.disconnect();
    console.warn(`[nextpress] Redis 不可用，对象缓存改用 LRU。${errorText(error)}`);
  };

  return {
    get driver() {
      return driver;
    },
    async get(key, group = "default") {
      if (driver === "lru") return memory.get(key, group);
      try {
        const raw = await client.get(storageKey(group, key));
        if (raw === null) return null;
        return parseValue(raw);
      } catch (error) {
        fail(error);
        return memory.get(key, group);
      }
    },
    async set(key, value, options = {}) {
      if (driver === "lru") return memory.set(key, value, options);
      const group = options.group ?? "default";
      const ttlSeconds = options.ttlSeconds ?? defaultTtlSeconds;
      try {
        await client.set(storageKey(group, key), JSON.stringify(value), "EX", ttlSeconds);
        await memory.set(key, value, options);
      } catch (error) {
        fail(error);
        await memory.set(key, value, options);
      }
    },
    async del(key, group = "default") {
      if (driver === "lru") return memory.del(key, group);
      try {
        await client.del(storageKey(group, key));
        await memory.del(key, group);
      } catch (error) {
        fail(error);
        await memory.del(key, group);
      }
    },
    async flushGroup(group) {
      if (driver === "lru") return memory.flushGroup(group);
      try {
        const found: string[] = [];
        const stream = client.scanStream({ match: `nextpress:${group}:*`, count: 100 });
        await new Promise<void>((resolve, reject) => {
          stream.on("data", (keys: string[]) => found.push(...keys));
          stream.on("end", () => resolve());
          stream.on("error", reject);
        });
        if (found.length > 0) await client.del(...found);
        await memory.flushGroup(group);
      } catch (error) {
        fail(error);
        await memory.flushGroup(group);
      }
    },
    async close() {
      await memory.close();
      if (driver === "redis") await client.quit().catch(() => client.disconnect());
    },
  };
}

function errorText(error: unknown) {
  if (error instanceof Error && error.message) return ` ${error.message}`;
  return "";
}
