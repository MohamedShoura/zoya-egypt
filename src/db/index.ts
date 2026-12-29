import { existsSync, mkdirSync, readFileSync } from "node:fs";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "./schema";

const SNAPSHOT = ".preview/db.tar.gz";
export type DB = PgDatabase<PgQueryResultHKT, typeof schema>;
const g = globalThis as unknown as { __zoyaDb?: Promise<DB> };

/** A hosted preview without a database: every server starts from the snapshot in ./.preview and forgets what visitors send. */
export const isPreview = () => !process.env.DATABASE_URL && !!(process.env.VERCEL || process.env.PREVIEW_MODE);
export const usingEmbedded = () => !process.env.DATABASE_URL;

async function connect(): Promise<DB> {
  if (process.env.DATABASE_URL) {
    const { Pool } = (await import("pg")).default;
    const { drizzle } = await import("drizzle-orm/node-postgres");
    return drizzle(new Pool({ connectionString: process.env.DATABASE_URL, max: 10 }), { schema }) as unknown as DB;
  }
  if (isPreview() && existsSync(SNAPSHOT)) {
    const { PGlite } = await import("@electric-sql/pglite");
    const { drizzle } = await import("drizzle-orm/pglite");
    return drizzle(new PGlite({ loadDataDir: new Blob([new Uint8Array(readFileSync(SNAPSHOT))], { type: "application/x-gzip" }) }), { schema }) as unknown as DB;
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
