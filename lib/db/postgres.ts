import { neon, Pool, types } from "@neondatabase/serverless";
import type { CustomTypesConfig } from "@neondatabase/serverless";
import type { Database } from "./sql";
import { sqlParams, tableNames, toPostgresPlaceholders } from "./sql";

const rawDateOids = new Set([1082, 1114, 1184]);

const customTypes: CustomTypesConfig = {
  getTypeParser(id, format) {
    if (id === 20) return (value: string) => Number(value);
    if (rawDateOids.has(id)) return (value: string) => value;
    return types.getTypeParser(id, format);
  },
};

type QueryRunner = (
  statement: string,
  params: readonly unknown[],
) => Promise<Record<string, unknown>[]>;

export function openPostgres(databaseUrl: string, prefix: string): Database {
  const sql = neon(databaseUrl);
  let pool: Pool | undefined;

  const getPool = () => {
    if (!pool) {
      pool = new Pool({
        connectionString: databaseUrl,
        max: 10,
        idleTimeoutMillis: 20_000,
        connectionTimeoutMillis: 15_000,
        application_name: "nextpress",
        types: customTypes,
      });
      pool.on("error", (error: Error) => {
        console.error("postgres pool error", error);
      });
    }
    return pool;
  };

  const queryViaHttp: QueryRunner = async (statement, params) => {
    const rows = await sql.query(toPostgresPlaceholders(statement), sqlParams(params), {
      types: customTypes,
    });
    return rows as Record<string, unknown>[];
  };

  const createClient = (run: QueryRunner, closable: boolean): Database => ({
    driver: "postgres",
    prefix,
    tables: tableNames(prefix),
    async query<T extends Record<string, unknown>>(
      statement: string,
      params: readonly unknown[] = [],
    ) {
      return (await run(statement, params)) as T[];
    },
    async execute(statement, params = []) {
      await run(statement, params);
    },
    async transaction(fn) {
      const client = await getPool().connect();
      try {
        await client.query("BEGIN");
        const tx = createClient(
          async (statement, params) =>
            (await client.query(toPostgresPlaceholders(statement), sqlParams(params))).rows,
          false,
        );
        const result = await fn(tx);
        await client.query("COMMIT");
        return result;
      } catch (error) {
        try {
          await client.query("ROLLBACK");
        } catch {}
        throw error;
      } finally {
        client.release();
      }
    },
    async close() {
      if (!closable || !pool) return;
      const current = pool;
      pool = undefined;
      await current.end();
    },
  });

  return createClient(queryViaHttp, true);
}
