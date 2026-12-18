export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  if (process.env.NODE_ENV !== "production") {
    const { migrate } = await import("@/lib/db/migrate");
    const applied = await migrate();
    if (applied.length > 0) {
      console.info(`[nextpress] 已迁移 ${applied.join(", ")}`);
    }
  }

  const { getCache } = await import("@/lib/cache");
  const cache = await getCache();
  console.info(`[nextpress] 对象缓存：${cache.driver}`);
}
