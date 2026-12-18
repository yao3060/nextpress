import { quoteIdent } from "./ddl";
import type { Database, SqlParams } from "./sql";

export async function insertRow(db: Database, sql: string, params: SqlParams, pk = "ID") {
  if (db.driver === "postgres") {
    const rows = await db.query<{ id: number }>(`${sql} RETURNING ${quoteIdent(pk)} AS id`, params);
    const id = Number(rows[0]?.id);
    if (!Number.isInteger(id) || id <= 0) throw new Error("插入后没有返回主键。");
    return id;
  }
  await db.execute(sql, params);
  const rows = await db.query<{ id: number }>("SELECT last_insert_rowid() AS id");
  const id = Number(rows[0]?.id);
  if (!Number.isInteger(id) || id <= 0) throw new Error("插入后没有返回主键。");
  return id;
}
