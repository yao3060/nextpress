import postgres from "postgres";
import type { Database } from "./sql";
import { sqlParams, tableNames, toPostgresPlaceholders } from "./sql";

const bigintAsNumber = {
  from: 20,
  to: 20,
  parse: (value: string) => Number(value),
  serialize: (value: number) => String(value),
};

const rawDateString = {
  from: [1082, 1114, 1184],
  parse: (value: string) => value,
};

type QueryClient = {
  unsafe(
    query: string,
    parameters?: (string | number | boolean | null)[],
  ): Promise<Record<string, unknown>[]>;
  begin<T>(fn: (tx: QueryClient) => Promise<T>): Promise<T>;
  end(options?: { timeout?: number }): Promise<void>;
};

export function openPostgres(databaseUrl: string, prefix: string): Database {
  const pooled = /neon\.tech|-pooler/i.test(databaseUrl);
  const needsSsl = pooled || /sslmode=require/i.test(databaseUrl);
  const sql = postgres(databaseUrl, {
    max: 10,
    idle_timeout: 20,
    connect_timeout: 15,
    prepare: !pooled,
    onnotice: () => {},
    connection: { application_name: "nextpress" },
    ...(needsSsl ? { ssl: "require" as const } : {}),
    types: { bigint: bigintAsNumber, rawDate: rawDateString },
  });
  return createClient(sql as unknown as QueryClient, prefix, true);
}

function createClient(sql: QueryClient, prefix: string, closable: boolean): Database {
  return {
    driver: "postgres",
    prefix,
    tables: tableNames(prefix),
    async query<T extends Record<string, unknown>>(
      statement: string,
      params: readonly unknown[] = [],
    ) {
      const rows = await sql.unsafe(toPostgresPlaceholders(statement), sqlParams(params));
      return rows as T[];
    },
    async execute(statement, params = []) {
      await sql.unsafe(toPostgresPlaceholders(statement), sqlParams(params));
    },
    transaction(fn) {
      return sql.begin((tx) => fn(createClient(tx, prefix, false)));
    },
    async close() {
      if (closable) await sql.end({ timeout: 5 });
    },
  };
}
