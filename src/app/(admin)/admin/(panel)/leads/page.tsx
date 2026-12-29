import type { Metadata } from "next";
import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import Link from "next/link";
import { Badge, PageHead, Table, Tabs, when } from "@/components/admin/ui";
import { getDb } from "@/db";
import { customers, leads, users } from "@/db/schema";
import { requireStaff } from "@/lib/auth";
import { KIND, label, leadScope } from "@/lib/crm";
import { STAGES, type Stage } from "@/lib/leads";
export const metadata: Metadata = { title: "Leads" };
/** The name typed on this request; a returning email can belong to a family or an office. */
const nameOf = (l: { details: unknown }, c: { name: string }) => (l.details as { contactName?: string } | null)?.contactName || c.name;
export default async function Page({ searchParams }: { searchParams: Promise<{ stage?: string; q?: string; view?: string; mine?: string; kind?: string }> }) {
  const me = await requireStaff("leads:read"), sp = await searchParams, db = await getDb();
  const q = (sp.q ?? "").trim().slice(0, 80), like = `%${q.replace(/[%_\\]/g, "\\$&")}%`, board = sp.view === "board";
  const rows = await db.select({ l: leads, c: customers, who: users.name }).from(leads).innerJoin(customers, eq(customers.id, leads.customerId)).leftJoin(users, eq(users.id, leads.assignedTo)).where(and(leadScope(me), sp.stage && !board ? eq(leads.stage, sp.stage) : undefined, sp.kind ? eq(leads.kind, sp.kind) : undefined, sp.mine ? eq(leads.assignedTo, me.id) : undefined, q ? or(ilike(customers.name, like), ilike(sql`${leads.details}->>'contactName'`, like), ilike(customers.email, like), ilike(customers.phone, like), ilike(customers.company, like), ilike(leads.ref, like)) : undefined)).orderBy(desc(leads.createdAt)).limit(300);
  const to = (o: Record<string, string | undefined>) => { const u = new URLSearchParams(Object.entries({ ...sp, ...o }).filter((x): x is [string, string] => !!x[1])); return `/admin/leads?${u}`; };
  return (<><PageHead title="Leads" text="Every request from the website, newest first."><Link className="btn btn-line min-h-11" href={to({ mine: sp.mine ? undefined : "1" })}>{sp.mine ? "Show everyone's" : "Only mine"}</Link><Link className="btn btn-line min-h-11" href={to({ view: board ? undefined : "board", stage: undefined })}>{board ? "Show as list" : "Show as board"}</Link></PageHead>
    <form className="mb-5 flex flex-wrap gap-2" action="/admin/leads"><label className="sr-only" htmlFor="q">Search leads</label><input id="q" name="q" defaultValue={q} placeholder="Name, email, phone, company or reference" className="input min-h-11 max-w-md" />{board && <input type="hidden" name="view" value="board" />}<button className="btn btn-primary min-h-11">Search</button></form>
    {!board && <Tabs on={sp.stage ?? ""} items={[{ key: "", label: "All", href: to({ stage: undefined }) }, ...Object.entries(STAGES).map(([k, v]) => ({ key: k, label: v, href: to({ stage: k }) }))]} />}
    {board ? <div className="grid auto-cols-[16rem] grid-flow-col gap-4 overflow-x-auto pb-4" tabIndex={0} role="region" aria-label="Pipeline board">{Object.entries(STAGES).map(([k, v]) => { const mine = rows.filter((r) => r.l.stage === k); return <section key={k} className="bg-[#e6eeea] p-3"><h2 className="mb-3 flex justify-between font-semibold">{v}<span>{mine.length}</span></h2><ul className="space-y-2">{mine.map(({ l, c, who }) => <li key={l.id}><Link href={`/admin/leads/${l.id}`} className="block rounded-[3px] border border-line bg-white p-3 hover:border-green"><span className="block font-semibold">{nameOf(l, c)}</span><span className="block text-[.9rem] text-soft">{label(KIND, l.kind)}{l.travellers ? `, ${l.travellers} people` : ""}</span><span className="block text-[.9rem] text-soft">{who ?? "Not assigned"}</span></Link></li>)}</ul></section>; })}</div>
      : <Table head={["Customer", "Request", "Stage", "Consultant", "Travel date", "Received"]} empty="No leads match. New website requests appear here straight away." rows={rows.map(({ l, c, who }) => ({ key: l.id, cells: [<div key="a"><Link className="link" href={`/admin/leads/${l.id}`}>{nameOf(l, c)}</Link><p className="text-soft">{c.company ?? c.phone ?? c.email}</p></div>, <div key="b">{label(KIND, l.kind)}<p className="text-soft">{l.ref}</p></div>, <Badge key="c" s={l.stage}>{STAGES[l.stage as Stage]}</Badge>, who ?? "–", l.startDate ? when(l.startDate) : "–", when(l.createdAt, true)] }))} />}</>);
}
