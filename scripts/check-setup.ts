import { createObjectCache } from "../lib/cache/store";
import { closeDb, getDb } from "../lib/db/client";
import { migrate } from "../lib/db/migrate";

const expected = [
  "commentmeta",
  "comments",
  "links",
  "options",
  "postmeta",
  "posts",
  "term_relationships",
  "term_taxonomy",
  "termmeta",
  "terms",
  "usermeta",
  "users",
];

async function main() {
  const applied = await migrate();
  const db = await getDb();
  const names =
    db.driver === "sqlite"
      ? await db.query<{ name: string }>(
          "SELECT name FROM sqlite_master WHERE type = 'table' AND name LIKE ? ORDER BY name",
          [`${db.prefix}%`],
        )
      : await db.query<{ name: string }>(
          "SELECT tablename AS name FROM pg_tables WHERE schemaname = 'public' AND tablename LIKE ? ORDER BY name",
          [`${db.prefix}%`],
        );
  const found = new Set(names.map((row) => row.name));
  const missing = expected.filter((name) => !found.has(`${db.prefix}${name}`));
  if (missing.length > 0) {
    throw new Error(`缺少数据表：${missing.join(", ")}`);
  }

  const options = await db.query<{ option_value: string }>(
    `SELECT option_value FROM ${db.tables.options} WHERE option_name = ?`,
    ["blogname"],
  );
  if (options[0]?.option_value !== "Nextpress") {
    throw new Error("默认选项 blogname 没有写入。");
  }

  const cache = await createObjectCache({ redisUrl: "redis://127.0.0.1:1" });
  if (cache.driver !== "lru") {
    throw new Error(`Redis 不可达时应该使用 LRU，实际是 ${cache.driver}。`);
  }
  await cache.set("ping", { ok: true }, { group: "health", ttlSeconds: 30 });
  const cached = await cache.get<{ ok: boolean }>("ping", "health");
  if (!cached?.ok) throw new Error("LRU 缓存读写失败。");
  await cache.flushGroup("health");
  const flushed = await cache.get("ping", "health");
  if (flushed !== null) throw new Error("LRU 分组清理失败。");

  await cache.close();
  await closeDb();
  console.log(`[nextpress] 基础设置可用：${db.driver}，${names.length} 张表，缓存回退 LRU。`);
  if (applied.length > 0) console.log(`[nextpress] 本次迁移：${applied.join(", ")}`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
