import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { Database } from "./sql";
import { sqlParams, tableNames } from "./sql";

export function openSqlite(databaseUrl: string, prefix: string): Database {
  const filename = sqliteFilename(databaseUrl);
  if (filename !== ":memory:") {
    fs.mkdirSync(path.dirname(filename), { recursive: true });
  }
  const db = new DatabaseSync(filename, { timeout: 5000 });
  db.exec("PRAGMA busy_timeout = 5000");
  if (filename !== ":memory:") db.exec("PRAGMA journal_mode = WAL");

  let inTransaction = false;
  const database: Database = {
    driver: "sqlite",
    prefix,
    tables: tableNames(prefix),
    query<T extends Record<string, unknown>>(sql: string, params: readonly unknown[] = []) {
      const statement = db.prepare(sql);
      const bound = sqlParams(params);
      const rows = bound.length === 0 ? statement.all() : statement.all(...bound);
      return Promise.resolve(rows.map(normalizeRow) as T[]);
    },
    execute(sql, params = []) {
      const bound = sqlParams(params);
      if (bound.length === 0) db.exec(sql);
      else db.prepare(sql).run(...bound);
      return Promise.resolve();
    },
    async transaction(fn) {
      if (inTransaction) return fn(database);
      inTransaction = true;
      db.exec("BEGIN");
      try {
        const result = await fn(database);
        db.exec("COMMIT");
        return result;
      } catch (error) {
        db.exec("ROLLBACK");
        throw error;
      } finally {
        inTransaction = false;
      }
    },
    close() {
      db.close();
      return Promise.resolve();
    },
  };
  return database;
}

export function sqliteFilename(databaseUrl: string) {
  if (databaseUrl === ":memory:" || databaseUrl === "file::memory:") return ":memory:";
  const raw = databaseUrl.startsWith("file:") ? databaseUrl.slice("file:".length) : databaseUrl;
  if (raw === ":memory:") return ":memory:";
  return path.resolve(raw);
}

function normalizeRow(row: Record<string, unknown>) {
  const normalized: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(row)) {
    normalized[key] = typeof value === "bigint" ? Number(value) : value;
  }
  return normalized;
}
