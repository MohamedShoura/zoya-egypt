import "server-only";
import { and, eq, gt, lt } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getDb } from "@/db";
import { accounts, sessions, users } from "@/db/schema";
import { newToken, sha256 } from "./crypto";
import { can, type Permission } from "./permissions";

const COOKIE = { staff: "zoya_staff", account: "zoya_account" } as const;
const TTL_H = { staff: 12, account: 24 * 30 } as const;
type Kind = keyof typeof COOKIE;

export async function startSession(kind: Kind, subjectId: string) {
  const db = await getDb();
  const token = newToken();
  const expiresAt = new Date(Date.now() + TTL_H[kind] * 3600_000);
  await db.delete(sessions).where(lt(sessions.expiresAt, new Date()));
  await db.insert(sessions).values({ tokenHash: sha256(token), kind, subjectId, expiresAt });
  (await cookies()).set(COOKIE[kind], token, {
    httpOnly: true, sameSite: "lax", expires: expiresAt, path: kind === "staff" ? "/admin" : "/",
    secure: (process.env.NEXT_PUBLIC_SITE_URL ?? "").startsWith("https"),
  });
}
export async function endSession(kind: Kind) {
  const jar = await cookies();
  const t = jar.get(COOKIE[kind])?.value;
  if (t) await (await getDb()).delete(sessions).where(eq(sessions.tokenHash, sha256(t)));
  jar.set(COOKIE[kind], "", { path: kind === "staff" ? "/admin" : "/", maxAge: 0 });
}
async function subject(kind: Kind) {
  const t = (await cookies()).get(COOKIE[kind])?.value;
  if (!t) return null;
  const [s] = await (await getDb()).select().from(sessions).where(and(eq(sessions.tokenHash, sha256(t)), eq(sessions.kind, kind), gt(sessions.expiresAt, new Date())));
  return s?.subjectId ?? null;
}
export const getStaff = cache(async () => {
  const id = await subject("staff");
  if (!id) return null;
  const [u] = await (await getDb()).select().from(users).where(and(eq(users.id, id), eq(users.active, true)));
  return u ? { id: u.id, name: u.name, email: u.email, role: u.role } : null;
});
export type Staff = NonNullable<Awaited<ReturnType<typeof getStaff>>>;

/** Every admin page and every admin action calls this. Hiding a menu item is never the protection. */
export async function requireStaff(p?: Permission): Promise<Staff> {
  const u = await getStaff();
  if (!u) redirect("/admin/login");
  if (p && !can(u.role, p)) redirect("/admin/denied");
  return u;
}
export const getAccount = cache(async () => {
  const id = await subject("account");
  if (!id) return null;
  const [a] = await (await getDb()).select().from(accounts).where(eq(accounts.id, id));
  return a ? { id: a.id, name: a.name, email: a.email, favorites: a.favorites } : null;
});
