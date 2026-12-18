export type SqlParams = readonly unknown[];

export type WordpressTables = {
  posts: string;
  postmeta: string;
  comments: string;
  commentmeta: string;
  terms: string;
  termmeta: string;
  termTaxonomy: string;
  termRelationships: string;
  users: string;
  usermeta: string;
  options: string;
  links: string;
};

export type Database = {
  driver: "sqlite" | "postgres";
  prefix: string;
  tables: WordpressTables;
  query<T extends Record<string, unknown>>(sql: string, params?: SqlParams): Promise<T[]>;
  execute(sql: string, params?: SqlParams): Promise<void>;
  transaction<T>(fn: (tx: Database) => Promise<T>): Promise<T>;
  close(): Promise<void>;
};

export function tableNames(prefix: string): WordpressTables {
  return {
    posts: `${prefix}posts`,
    postmeta: `${prefix}postmeta`,
    comments: `${prefix}comments`,
    commentmeta: `${prefix}commentmeta`,
    terms: `${prefix}terms`,
    termmeta: `${prefix}termmeta`,
    termTaxonomy: `${prefix}term_taxonomy`,
    termRelationships: `${prefix}term_relationships`,
    users: `${prefix}users`,
    usermeta: `${prefix}usermeta`,
    options: `${prefix}options`,
    links: `${prefix}links`,
  };
}

export function sqlParams(params: SqlParams = []): (string | number | boolean | null)[] {
  return params.map((value) => {
    if (value === undefined || value === null) return null;
    if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
      return value;
    }
    if (typeof value === "bigint") return Number(value);
    throw new Error("SQL 参数只支持字符串、数字、布尔值或 null。");
  });
}

/** Convert `?` placeholders to `$1` style, leaving quotes and comments alone. */
export function toPostgresPlaceholders(sql: string) {
  let out = "";
  let index = 0;
  let count = 0;
  while (index < sql.length) {
    const char = sql[index];
    if (char === "'" || char === '"') {
      const start = index;
      index += 1;
      while (index < sql.length) {
        if (sql[index] === char && sql[index + 1] === char) {
          index += 2;
          continue;
        }
        if (sql[index] === char) {
          index += 1;
          break;
        }
        index += 1;
      }
      out += sql.slice(start, index);
      continue;
    }
    if (char === "-" && sql[index + 1] === "-") {
      const start = index;
      while (index < sql.length && sql[index] !== "\n") index += 1;
      out += sql.slice(start, index);
      continue;
    }
    if (char === "?") {
      count += 1;
      out += `$${count}`;
      index += 1;
      continue;
    }
    out += char;
    index += 1;
  }
  return out;
}
