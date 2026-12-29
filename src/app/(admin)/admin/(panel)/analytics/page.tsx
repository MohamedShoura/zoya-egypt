import type { Metadata } from "next";
import { count, gte } from "drizzle-orm";
import { Bars, PageHead, Panel, Table, Tabs } from "@/components/admin/ui";
import { getDb } from "@/db";
import { events, leads, subscribers } from "@/db/schema";
import { requireStaff } from "@/lib/auth";
import { tally } from "@/lib/metrics";
import { can } from "@/lib/permissions";
export const metadata: Metadata = { title: "Marketing analytics" };
const NAME: Record<string, string> = { page_view: "Page views", whatsapp_click: "WhatsApp clicks", phone_click: "Phone calls started", package_view: "Package views", package_compare: "Package comparisons", quote_request: "Quote requests", form_submit: "Forms sent", builder_start: "Trip builder started", builder_complete: "Trip builder finished", corporate_inquiry: "Corporate inquiries", pdf_download: "PDF downloads", mood_complete: "Mood quiz finished", concierge_open: "Concierge opened", favorite_add: "Items saved", booking_confirmed: "Bookings confirmed" };
export default async function Page({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const me = await requireStaff("analytics:read");
  const asked = (await searchParams).p ?? "", p = ["7", "30", "90"].includes(asked) ? asked : "30", db = await getDb();
  // eslint-disable-next-line react-hooks/purity -- rendered once per request on the server
  const since = new Date(Date.now() - +p * 864e5);
  const [ev, ls, [{ n }]] = await Promise.all([db.select({ name: events.name, slug: events.slug, path: events.path, source: events.source, visit: events.visit, locale: events.locale }).from(events).where(gte(events.createdAt, since)), db.select({ source: leads.source }).from(leads).where(gte(leads.createdAt, since)), db.select({ n: count() }).from(subscribers)]);
  const c = Object.fromEntries(tally(ev.map((e) => e.name))), visits = new Map(ev.filter((e) => e.visit).map((e) => [e.visit, e.source ?? "direct"])), src = tally([...visits.values()]), from = Object.fromEntries(tally(ls.map((l) => l.source)));
  return (<><PageHead title="Marketing analytics" text="Counts only visitors who allowed it, so real traffic is higher. Leads are always complete.">{can(me.role, "settings:write") && <a className="btn btn-line min-h-11" download href="/admin/analytics/subscribers">Newsletter list ({n})</a>}</PageHead><Tabs on={p} items={["7", "30", "90"].map((k) => ({ key: k, label: `Last ${k} days`, href: `/admin/analytics?p=${k}` }))} />
    <div className="grid gap-6 lg:grid-cols-2"><Panel title="Actions"><Bars rows={Object.entries(NAME).map(([k, v]): [string, number] => [v, c[k] ?? 0]).filter((r) => r[1]).sort((a, b) => b[1] - a[1])} /></Panel><Panel title="Most viewed packages"><Bars rows={tally(ev.filter((e) => e.name === "package_view").flatMap((e) => e.slug ?? []))} /></Panel><Panel title="Most viewed pages"><Bars rows={tally(ev.filter((e) => e.name === "page_view").map((e) => e.path))} /></Panel><Panel title="Trip builder"><Bars rows={c.builder_start ? [["Started", c.builder_start], ["Finished", c.builder_complete ?? 0]] : []} /></Panel></div>
    <h2 className="mb-3 mt-9 text-lg font-semibold">Where people come from</h2><Table head={["Source", "Visits counted", "Leads"]} empty="Nothing recorded in this period." rows={[...new Set([...src.map((x) => x[0]), ...Object.keys(from)])].map((s) => ({ key: s, cells: [s, src.find((x) => x[0] === s)?.[1] ?? 0, from[s] ?? 0] }))} /></>);
}
