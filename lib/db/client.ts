import type { Database } from "./sql";

const globalStore = globalThis as typeof globalThis & {
  __nextpressDb?: Database;
};

export async function getDb(): Promise<Database> {
  if (globalStore.__nextpressDb) return globalStore.__nextpressDb;
  const { getEnv } = await import("../env");
  const env = getEnv();
  const database =
    env.driver === "sqlite"
      ? (await import("./sqlite")).openSqlite(env.databaseUrl, env.tablePrefix)
      : (await import("./postgres")).openPostgres(env.databaseUrl, env.tablePrefix);
  globalStore.__nextpressDb = database;
  return database;
}

export async function closeDb() {
  const database = globalStore.__nextpressDb;
  globalStore.__nextpressDb = undefined;
  await database?.close();
}
