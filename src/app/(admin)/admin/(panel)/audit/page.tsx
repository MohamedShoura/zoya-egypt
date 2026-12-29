import type { Metadata } from "next";
import { desc, ilike } from "drizzle-orm";
import { PageHead, Table, when } from "@/components/admin/ui";
import { getDb } from "@/db";
import { audit } from "@/db/schema";
import { requireStaff } from "@/lib/auth";
export const metadata: Metadata = { title: "Audit log" };
export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireStaff("audit:read");
  const q = ((await searchParams).q ?? "").replace(/[^\w.-]/g, "").slice(0, 40), rows = await (await getDb()).select().from(audit).where(q ? ilike(audit.action, `%${q}%`) : undefined).orderBy(desc(audit.createdAt)).limit(300);
  return (<><PageHead title="Audit log" text="Who did what, newest first. Entries can't be edited here." /><form className="mb-5 flex gap-2"><label className="sr-only" htmlFor="q">Filter by action</label><input id="q" name="q" defaultValue={q} placeholder="Action, for example quote or login" className="input min-h-11 max-w-md" /><button className="btn btn-primary min-h-11">Filter</button></form><Table head={["When", "Who", "Action", "On", "Details"]} empty="No entries match." rows={rows.map((a) => ({ key: a.id, cells: [<span key="t" className="whitespace-nowrap">{when(a.createdAt, true)}</span>, a.actor, a.action, a.entity, <span key="d" className="block max-w-[44ch] break-words text-[.9rem] text-soft">{Object.keys(a.meta).length ? JSON.stringify(a.meta).slice(0, 220) : ""}</span>] }))} /></>);
}
