import type { Metadata } from "next";
import { and, asc, eq, gte, isNotNull, notInArray } from "drizzle-orm";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Badge, Bars, PageHead, Panel, Table, Tabs, money, when } from "@/components/admin/ui";
import { getDb } from "@/db";
import { bookings, content, customers, leads, users } from "@/db/schema";
import { requireStaff } from "@/lib/auth";
import { STAGES, type Stage } from "@/lib/leads";
import { metrics } from "@/lib/metrics";
import { can } from "@/lib/permissions";
export const metadata: Metadata = { title: "Dashboard" };
const PERIOD = { "30": "Last 30 days", "90": "Last 90 days", "365": "Last 12 months", all: "All time" } as const;
export default async function Page({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const me = await requireStaff();
  if (!can(me.role, "dashboard:read")) redirect(can(me.role, "leads:read") ? "/admin/leads" : "/admin/content/journey");
  const asked = (await searchParams).p ?? "", p = (asked in PERIOD ? asked : "90") as keyof typeof PERIOD, db = await getDb();
  // eslint-disable-next-line react-hooks/purity -- rendered once per request on the server
  const now = Date.now(), since = p === "all" ? new Date(0) : new Date(now - +p * 864e5);
  const [ls, bs, staff, items, due] = await Promise.all([
    db.select().from(leads).where(gte(leads.createdAt, since)),
    db.select({ leadId: bookings.leadId, status: bookings.status, currency: bookings.currency, total: bookings.total, journeySlug: leads.journeySlug }).from(bookings).innerJoin(leads, eq(leads.id, bookings.leadId)).where(gte(leads.createdAt, since)),
    db.select({ id: users.id, name: users.name }).from(users), db.select({ slug: content.slug, data: content.data }).from(content),
    db.select({ id: leads.id, ref: leads.ref, at: leads.followUpAt, name: customers.name, stage: leads.stage }).from(leads).innerJoin(customers, eq(customers.id, leads.customerId)).where(and(isNotNull(leads.followUpAt), notInArray(leads.stage, ["won", "lost"]))).orderBy(asc(leads.followUpAt)).limit(6),
  ]);
  const m = metrics(ls, bs), name = (s: string) => { const d = items.find((i) => i.slug === s)?.data as { title?: { en: string }; name?: { en: string } } | undefined; return d?.title?.en ?? d?.name?.en ?? s; };
  const named = (r: [string, number][]) => r.map(([k, n]): [string, number] => [name(k), n]);
  const stat: [string, string, string?][] = [["Total leads", String(m.leads)], ["Qualified leads", String(m.qualified), "Reached Qualified or later"], ["Booking requests", String(m.requests)], ["Confirmed bookings", String(m.confirmed)], ["Conversion rate", m.conversion === null ? "–" : `${m.conversion}%`, "Leads with a confirmed booking"], ["Lost opportunities", String(m.lost)]];
  return (<><PageHead title="Dashboard" text="Counted from the leads received in this period and their bookings." />
    <Tabs on={p} items={Object.entries(PERIOD).map(([k, v]) => ({ key: k, label: v, href: `/admin?p=${k}` }))} />
    <dl className="grid grid-cols-2 border border-line bg-white md:grid-cols-3 xl:grid-cols-6">{stat.map(([k, v, n]) => <div key={k} className="border-b border-e border-line p-5"><dt className="text-[.95rem] text-soft">{k}</dt><dd className="mt-1 text-3xl font-semibold tabular-nums">{v}</dd>{n && <dd className="mt-1 text-[.85rem] text-soft">{n}</dd>}</div>)}</dl>
    <div className="mt-6 grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
      <Panel title="Revenue">{m.revenue.length ? <ul className="space-y-4">{m.revenue.map((r) => <li key={r.currency}><p className="text-2xl font-semibold tabular-nums">{money(r.sum, r.currency)}</p><p className="text-soft">Average booking {money(r.average, r.currency)}</p></li>)}</ul> : <p className="text-soft">Revenue appears when a booking is confirmed.</p>}</Panel>
      <Panel title="Pipeline"><Bars rows={Object.entries(STAGES).map(([k, v]): [string, number] => [v, m.stages[k] ?? 0])} /></Panel>
      <Panel title="Next reminders">{due.length ? <ul className="divide-y divide-line">{due.map((d) => <li key={d.id} className="flex items-center justify-between gap-3 py-2.5"><Link className="link" href={`/admin/leads/${d.id}`}>{d.name}</Link><span className={+d.at! < now ? "font-semibold text-alert" : "text-soft"}>{when(d.at, true)}</span></li>)}</ul> : <p className="text-soft">No reminders set. Add one from any lead.</p>}</Panel>
      <Panel title="Popular destinations"><Bars rows={named(m.destinations)} /></Panel><Panel title="Most requested packages"><Bars rows={named(m.journeys)} /></Panel><Panel title="Lead sources"><Bars rows={m.sources} /></Panel><Panel title="Why leads were lost"><Bars rows={m.lostReasons} empty="No lost leads in this period." /></Panel>
    </div>
    <h2 className="mb-4 mt-9 text-lg font-semibold">Sales performance</h2>
    <Table head={["Consultant", "Leads", "Confirmed", "Conversion"]} empty="No leads in this period." rows={m.people.map(([id, v]) => ({ key: id || "none", cells: [id ? staff.find((s) => s.id === id)?.name ?? "Former user" : "Not assigned", v.n, v.won, `${Math.round((v.won / v.n) * 100)}%`] }))} />
    <h2 className="mb-4 mt-9 text-lg font-semibold">Newest leads</h2>
    <Table head={["Reference", "Received", "Stage"]} empty="Requests from the website appear here." rows={[...ls].sort((a, b) => +b.createdAt - +a.createdAt).slice(0, 6).map((l) => ({ key: l.id, cells: [<Link key="a" className="link" href={`/admin/leads/${l.id}`}>{l.ref}</Link>, when(l.createdAt, true), <Badge key="b" s={l.stage}>{STAGES[l.stage as Stage]}</Badge>] }))} /></>);
}
