import type { Metadata } from "next";
import { and, desc, eq } from "drizzle-orm";
import Link from "next/link";
import { Badge, PageHead, Table, when } from "@/components/admin/ui";
import { getDb } from "@/db";
import { customers, leads } from "@/db/schema";
import { requireStaff } from "@/lib/auth";
import { label, leadScope } from "@/lib/crm";
import { STAGES } from "@/lib/leads";
import { UI } from "@/dict/ui";
export const metadata: Metadata = { title: "Corporate and B2B" };
export default async function Page() {
  const me = await requireStaff("leads:read");
  const rows = await (await getDb()).select({ l: leads, c: customers }).from(leads).innerJoin(customers, eq(customers.id, leads.customerId)).where(and(eq(leads.kind, "corporate"), leadScope(me))).orderBy(desc(leads.createdAt)).limit(400);
  const say = (g: string, v: unknown) => (UI as Record<string, { en: string }>)[`${g}.${v}`]?.en ?? "–";
  const orgs = Object.values(rows.reduce<Record<string, { name: string; type: string; n: number; people: number; open: number; last: Date }>>((a, { l, c }) => { const name = c.company || c.name, o = (a[name.toLowerCase()] ??= { name, type: say("co.t", l.details.businessType), n: 0, people: 0, open: 0, last: l.createdAt }); o.n++; o.people += l.travellers ?? 0; if (!["won", "lost"].includes(l.stage)) o.open++; return a; }, {}));
  return (<><PageHead title="Corporate and B2B" text="Companies, schools, agencies and organisers that asked for a proposal." /><h2 className="mb-3 text-lg font-semibold">Organisations</h2><Table head={["Organisation", "Type", "Requests", "Open", "People in total", "Latest"]} empty="Proposal requests from the website appear here." rows={orgs.map((o) => ({ key: o.name, cells: [<Link key="a" className="link" href={`/admin/leads?kind=corporate&q=${encodeURIComponent(o.name)}`}>{o.name}</Link>, o.type, o.n, o.open, o.people || "–", when(o.last)] }))} />
    <h2 className="mb-3 mt-9 text-lg font-semibold">Requests</h2><Table head={["Reference", "Organisation", "What", "Destination", "People", "Dates", "Stage"]} empty="Nothing yet." rows={rows.map(({ l, c }) => ({ key: l.id, cells: [<Link key="a" className="link" href={`/admin/leads/${l.id}`}>{l.ref}</Link>, c.company ?? c.name, say("co.e", l.details.eventType), String(l.details.destination || l.destinations.join(", ") || "–"), l.travellers ?? "–", l.startDate ? when(l.startDate) : "–", <Badge key="b" s={l.stage}>{label(STAGES, l.stage)}</Badge>] }))} /></>);
}
