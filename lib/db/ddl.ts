import type { DatabaseDriver } from "../env";
import type { WpColumn, WpTable } from "./wordpress-schema";
import { wordpressSchema } from "./wordpress-schema";

const IDENTIFIER = /^[A-Za-z_][A-Za-z0-9_]*$/;

export function quoteIdent(name: string) {
  if (!IDENTIFIER.test(name)) {
    throw new Error(`非法 SQL 标识符：${name}`);
  }
  return name === name.toLowerCase() ? name : `"${name}"`;
}

export function schemaStatements(driver: DatabaseDriver, prefix: string) {
  return wordpressSchema.flatMap((table) => createTable(driver, prefix, table));
}

export function migrationsTableStatement(driver: DatabaseDriver) {
  if (driver === "sqlite") {
    return `CREATE TABLE IF NOT EXISTS nextpress_migrations (
  id integer PRIMARY KEY AUTOINCREMENT,
  name text NOT NULL UNIQUE,
  applied_at text NOT NULL
)`;
  }
  return `CREATE TABLE IF NOT EXISTS nextpress_migrations (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL UNIQUE,
  applied_at text NOT NULL
)`;
}

function createTable(driver: DatabaseDriver, prefix: string, table: WpTable) {
  const tableName = quoteIdent(`${prefix}${table.name}`);
  const columns = table.columns.map((column) => columnSql(driver, column));
  if (table.primaryKey) {
    columns.push(`PRIMARY KEY (${table.primaryKey.map(quoteIdent).join(", ")})`);
  }
  const statements = [`CREATE TABLE IF NOT EXISTS ${tableName} (\n  ${columns.join(",\n  ")}\n)`];
  for (const index of table.indexes ?? []) {
    const indexName = quoteIdent(`${prefix}${table.name}_${index.name}`);
    const unique = index.unique ? "UNIQUE " : "";
    statements.push(
      `CREATE ${unique}INDEX IF NOT EXISTS ${indexName} ON ${tableName} (${index.columns.map(quoteIdent).join(", ")})`,
    );
  }
  return statements;
}

function columnSql(driver: DatabaseDriver, column: WpColumn) {
  const name = quoteIdent(column.name);
  if (column.type === "pk") {
    return driver === "sqlite"
      ? `${name} integer PRIMARY KEY AUTOINCREMENT`
      : `${name} bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY`;
  }
  const parts = [name, columnType(driver, column)];
  if (!column.nullable) parts.push("NOT NULL");
  if (column.default !== undefined) parts.push(`DEFAULT ${sqlLiteral(column.default)}`);
  return parts.join(" ");
}

function columnType(driver: DatabaseDriver, column: WpColumn) {
  switch (column.type) {
    case "bigint":
      return driver === "sqlite" ? "integer" : "bigint";
    case "int":
      return "integer";
    case "varchar":
      return `varchar(${column.length ?? 255})`;
    case "text":
    case "datetime":
      return "text";
    case "pk":
      return "integer";
  }
}

function sqlLiteral(value: string | number) {
  if (typeof value === "number") return String(value);
  return `'${value.replaceAll("'", "''")}'`;
}
