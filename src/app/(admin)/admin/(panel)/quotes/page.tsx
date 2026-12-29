import type { Metadata } from "next";
import { and, desc, eq } from "drizzle-orm";
import Link from "next/link";
import { Badge, PageHead, Table, Tabs, money, when } from "@/components/admin/ui";
import { getDb } from "@/db";
import { customers, leads, quotations } from "@/db/schema";
import { requireStaff } from "@/lib/auth";
import { label, leadScope, QUOTE_STATUS } from "@/lib/crm";
import { can } from "@/lib/permissions";
import { totals } from "@/lib/quote";
export const metadata: Metadata = { title: "Quotations" };
export default async function Page({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  const me = await requireStaff("quotes:read"), st = (await searchParams).s ?? "", m = can(me.role, "margins:read");
  const rows = await (await getDb()).select({ q: quotations, name: customers.name }).from(quotations).innerJoin(leads, eq(leads.id, quotations.leadId)).innerJoin(customers, eq(customers.id, leads.customerId)).where(and(leadScope(me), st ? eq(quotations.status, st) : undefined)).orderBy(desc(quotations.createdAt)).limit(300);
  return (<><PageHead title="Quotations" text="Start a new one from the customer's lead." /><Tabs on={st} items={[{ key: "", label: "All", href: "/admin/quotes" }, ...Object.entries(QUOTE_STATUS).map(([k, v]) => ({ key: k, label: v, href: `/admin/quotes?s=${k}` }))]} />
    <Table head={["Number", "Customer", "Total", ...(m ? ["Margin"] : []), "Valid until", "Status"]} empty="No quotations here." rows={rows.map(({ q, name }) => { const t = totals(q.lines); return { key: q.id, cells: [<Link key="a" className="link" href={`/admin/quotes/${q.id}`}>{q.number}</Link>, name, money(t.price, q.currency), ...(m ? [`${t.margin}%`] : []), when(q.validUntil), <Badge key="b" s={q.status}>{label(QUOTE_STATUS, q.status)}</Badge>] }; })} /></>);
}
