import { loadEnvConfig } from "@next/env";

export type DatabaseDriver = "sqlite" | "postgres";
export type DbConnection = "sqlite" | "pgsql";

export type AppEnv = {
  nodeEnv: "development" | "production" | "test";
  databaseUrl: string;
  driver: DatabaseDriver;
  tablePrefix: string;
  redisUrl: string | null;
  cacheLruMax: number;
  cacheDefaultTtl: number;
  siteUrl: string;
};

let loaded = false;

export function ensureEnvLoaded() {
  if (loaded) return;
  loadEnvConfig(process.cwd(), process.env.NODE_ENV !== "production");
  loaded = true;
}

export function getEnv(): AppEnv {
  ensureEnvLoaded();
  const nodeEnv = resolveNodeEnv(process.env.NODE_ENV);
  const connection = resolveConnection(process.env.DB_CONNECTION);
  const { databaseUrl, driver } = resolveDatabase(nodeEnv, process.env.DATABASE_URL, connection);
  return {
    nodeEnv,
    databaseUrl,
    driver,
    tablePrefix: resolvePrefix(process.env.DB_TABLE_PREFIX),
    redisUrl: blankToNull(process.env.REDIS_URL),
    cacheLruMax: positiveInt("CACHE_LRU_MAX", 1000),
    cacheDefaultTtl: positiveInt("CACHE_DEFAULT_TTL", 300),
    siteUrl: blankToNull(process.env.NEXT_PUBLIC_SITE_URL) ?? "http://localhost:3000",
  };
}

function resolveNodeEnv(value: string | undefined): AppEnv["nodeEnv"] {
  if (value === "production" || value === "test") return value;
  return "development";
}

function resolveConnection(raw: string | undefined): DbConnection | undefined {
  const value = raw?.trim().toLowerCase();
  if (!value) return undefined;
  if (value === "sqlite" || value === "pgsql") return value;
  throw new Error("DB_CONNECTION 只能是 sqlite 或 pgsql。");
}

function isPostgresUrl(value: string) {
  return value.startsWith("postgres://") || value.startsWith("postgresql://");
}

function resolveDatabase(
  nodeEnv: AppEnv["nodeEnv"],
  raw: string | undefined,
  connection: DbConnection | undefined,
) {
  const configuredUrl = raw?.trim() ?? "";
  if (connection === "sqlite") {
    if (nodeEnv === "production") {
      throw new Error("生产环境不能使用 SQLite（DB_CONNECTION=sqlite），请使用 pgsql。");
    }
    const databaseUrl =
      configuredUrl.startsWith("file:") || configuredUrl === ":memory:"
        ? configuredUrl
        : "file:./data/nextpress.sqlite";
    return { databaseUrl, driver: "sqlite" as const };
  }
  if (connection === "pgsql") {
    if (!isPostgresUrl(configuredUrl)) {
      throw new Error(
        "DB_CONNECTION=pgsql 时，DATABASE_URL 必须是 postgres:// 或 postgresql:// 开头的连接串。",
      );
    }
    return { databaseUrl: configuredUrl, driver: "postgres" as const };
  }

  const databaseUrl =
    configuredUrl || (nodeEnv === "production" ? "" : "file:./data/nextpress.sqlite");
  if (!databaseUrl) {
    throw new Error("生产环境必须设置 DATABASE_URL，使用 Postgres 或 Neon 连接串。");
  }
  if (databaseUrl.startsWith("file:") || databaseUrl === ":memory:") {
    if (nodeEnv === "production") {
      throw new Error(
        "生产环境的 DATABASE_URL 必须是 postgres:// 或 postgresql://，不能使用 SQLite。",
      );
    }
    return { databaseUrl, driver: "sqlite" as const };
  }
  if (isPostgresUrl(databaseUrl)) {
    return { databaseUrl, driver: "postgres" as const };
  }
  throw new Error("DATABASE_URL 必须以 file:、postgres:// 或 postgresql:// 开头。");
}

function resolvePrefix(raw: string | undefined) {
  const prefix = raw?.trim() || "wp_";
  if (!/^[A-Za-z][A-Za-z0-9_]*$/.test(prefix)) {
    throw new Error("DB_TABLE_PREFIX 只能包含字母、数字和下划线，并且以字母开头。");
  }
  return prefix;
}

function positiveInt(name: string, fallback: number) {
  const raw = process.env[name];
  if (!raw?.trim()) return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`${name} 必须是正整数。`);
  }
  return value;
}

function blankToNull(value: string | undefined) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}
