import type { Metadata } from "next";
import { and, count, desc, eq, ilike, max, or } from "drizzle-orm";
import Link from "next/link";
import { PageHead, Table, when } from "@/components/admin/ui";
import { getDb } from "@/db";
import { customers, leads } from "@/db/schema";
import { requireStaff } from "@/lib/auth";
import { leadScope } from "@/lib/crm";
export const metadata: Metadata = { title: "Customers" };
export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const me = await requireStaff("leads:read"), q = ((await searchParams).q ?? "").trim().slice(0, 80), like = `%${q.replace(/[%_\\]/g, "\\$&")}%`;
  const rows = await (await getDb()).select({ id: customers.id, name: customers.name, company: customers.company, phone: customers.phone, email: customers.email, n: count(leads.id), last: max(leads.createdAt) }).from(customers).innerJoin(leads, eq(leads.customerId, customers.id)).where(and(leadScope(me), q ? or(ilike(customers.name, like), ilike(customers.email, like), ilike(customers.phone, like), ilike(customers.company, like)) : undefined)).groupBy(customers.id).orderBy(desc(max(leads.createdAt))).limit(300);
  return (<><PageHead title="Customers" text="One profile per email or phone number." /><form className="mb-5 flex gap-2"><label className="sr-only" htmlFor="q">Search customers</label><input id="q" name="q" defaultValue={q} placeholder="Name, email, phone or company" className="input min-h-11 max-w-md" /><button className="btn btn-primary min-h-11">Search</button></form><Table head={["Customer", "Company", "Contact", "Requests", "Latest"]} empty="No customers match." rows={rows.map((c) => ({ key: c.id, cells: [<Link key="a" className="link" href={`/admin/customers/${c.id}`}>{c.name}</Link>, c.company ?? "–", c.phone ?? c.email ?? "–", c.n, when(c.last)] }))} /></>);
}
