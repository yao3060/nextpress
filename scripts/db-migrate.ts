import { closeDb } from "../lib/db/client";
import { migrate } from "../lib/db/migrate";
import { getEnv } from "../lib/env";

async function main() {
  const applied = await migrate();
  const env = getEnv();
  const target = env.driver === "sqlite" ? env.databaseUrl : redact(env.databaseUrl);
  console.log(
    applied.length === 0
      ? `[nextpress] ${env.driver} 已是最新（${target}）`
      : `[nextpress] ${env.driver} 已迁移 ${applied.join(", ")}（${target}）`,
  );
  await closeDb();
}

function redact(url: string) {
  try {
    const parsed = new URL(url);
    return `${parsed.hostname}${parsed.pathname}`;
  } catch {
    return url.replace(/\/\/[^@/]+@/, "//");
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
