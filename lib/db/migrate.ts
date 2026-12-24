import { getEnv } from "../env";
import { serializeWpRoles } from "../wp-roles-data";
import { getDb } from "./client";
import { migrationsTableStatement, schemaStatements } from "./ddl";

const MIGRATIONS = ["001_wordpress_schema", "002_default_options", "003_wordpress_roles"] as const;

export async function migrate() {
  const env = getEnv();
  const db = await getDb();
  await db.execute(migrationsTableStatement(env.driver));
  const appliedRows = await db.query<{ name: string }>("SELECT name FROM nextpress_migrations");
  const applied = new Set(appliedRows.map((row) => row.name));
  const fresh: string[] = [];

  for (const name of MIGRATIONS) {
    if (applied.has(name)) continue;
    const statements =
      name === "001_wordpress_schema"
        ? schemaStatements(env.driver, env.tablePrefix)
        : name === "003_wordpress_roles"
          ? roleSeedStatements(db.tables.options, env.tablePrefix)
          : seedStatements(db.tables.options);
    await db.transaction(async (tx) => {
      for (const statement of statements) {
        if (typeof statement === "string") await tx.execute(statement);
        else await tx.execute(statement.sql, statement.params);
      }
      await tx.execute("INSERT INTO nextpress_migrations (name, applied_at) VALUES (?, ?)", [
        name,
        new Date().toISOString(),
      ]);
    });
    fresh.push(name);
  }

  return fresh;
}

function seedStatements(optionsTable: string) {
  const siteUrl = getEnv().siteUrl;
  const options: Array<[string, string, string]> = [
    ["blogname", "Nextpress", "on"],
    ["blogdescription", "", "on"],
    ["siteurl", siteUrl, "on"],
    ["home", siteUrl, "on"],
    ["users_can_register", "0", "on"],
    ["posts_per_page", "10", "on"],
    ["comment_registration", "0", "on"],
    ["permalink_structure", "/%postname%/", "on"],
    ["date_format", "Y-m-d", "on"],
    ["time_format", "H:i", "on"],
    ["timezone_string", "", "on"],
  ];
  return options.map(([name, value, autoload]) => ({
    sql: `INSERT INTO ${optionsTable} (option_name, option_value, autoload)
SELECT ?, ?, ?
WHERE NOT EXISTS (SELECT 1 FROM ${optionsTable} WHERE option_name = ?)`,
    params: [name, value, autoload, name],
  }));
}

/** Mirrors WordPress's wp_user_roles option and default_role setting. */
function roleSeedStatements(optionsTable: string, prefix: string) {
  const options: Array<[string, string]> = [
    [`${prefix}user_roles`, serializeWpRoles()],
    ["default_role", "subscriber"],
  ];
  return options.map(([name, value]) => ({
    sql: `INSERT INTO ${optionsTable} (option_name, option_value, autoload)
SELECT ?, ?, 'yes'
WHERE NOT EXISTS (SELECT 1 FROM ${optionsTable} WHERE option_name = ?)`,
    params: [name, value, name],
  }));
}
