import "server-only";
import { eq, lt, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { getDb } from "@/db";
import { rateLimits } from "@/db/schema";
import { sha256 } from "./crypto";

/** Fixed-window limiter stored in PostgreSQL, so it holds across server instances. IPs are stored hashed. */
export async function allow(action: string, limit: number, windowSec: number, subject?: string) {
  const h = await headers();
  const ip = subject ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const window = Math.floor(Date.now() / 1000 / windowSec) * windowSec;
  const key = sha256(`${action}:${ip}`);
  const db = await getDb();
  if (Math.random() < 0.02) await db.delete(rateLimits).where(lt(rateLimits.window, window - 86400));
  const [r] = await db.insert(rateLimits).values({ key, window, count: 1 }).onConflictDoUpdate({ target: [rateLimits.key, rateLimits.window], set: { count: sql`${rateLimits.count} + 1` } }).returning();
  return r.count <= limit;
}

/** After a correct password the account's failed tries no longer count, so busy staff are never locked out. */
export async function forgive(action: string, subject: string) {
  await (await getDb()).delete(rateLimits).where(eq(rateLimits.key, sha256(`${action}:${subject}`)));
}
