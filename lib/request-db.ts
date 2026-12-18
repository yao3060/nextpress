import "server-only";

import { connection } from "next/server";
import { getDb, type Database } from "@/lib/db";

export async function requestDb(): Promise<Database> {
  await connection();
  return getDb();
}
