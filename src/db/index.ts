import { mkdirSync } from "node:fs";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "./schema";

export type DB = PgDatabase<PgQueryResultHKT, typeof schema>;
const g = globalThis as unknown as { __zoyaDb?: Promise<DB> };

export const usingEmbedded = () => !process.env.DATABASE_URL;

async function connect(): Promise<DB> {
  if (process.env.DATABASE_URL) {
    const { Pool } = (await import("pg")).default;
    const { drizzle } = await import("drizzle-orm/node-postgres");
    return drizzle(new Pool({ connectionString: process.env.DATABASE_URL, max: 10 }), { schema }) as unknown as DB;
  }
  // Demo / development: a real PostgreSQL engine embedded in the process, persisted in ./.data
  const dir = process.env.EMBEDDED_DB_DIR ?? ".data/db";
  mkdirSync(dir, { recursive: true });
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  return drizzle(new PGlite(dir), { schema }) as unknown as DB;
}

export function getDb(): Promise<DB> {
  return (g.__zoyaDb ??= connect());
}
export { schema };
