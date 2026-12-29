import type { Metadata } from "next";
import { and, desc, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eraseCustomer, saveCustomer } from "@/app/(admin)/actions";
import { ActionForm, F } from "@/components/admin/form";
import { Badge, PageHead, Panel, Table, when } from "@/components/admin/ui";
import { getDb } from "@/db";
import { customers, leads } from "@/db/schema";
import { requireStaff } from "@/lib/auth";
import { KIND, label, leadScope } from "@/lib/crm";
import { STAGES } from "@/lib/leads";
import { can } from "@/lib/permissions";
export const metadata: Metadata = { title: "Customer" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireStaff("leads:read"), { id } = await params, db = await getDb();
  const ls = await db.select().from(leads).where(and(eq(leads.customerId, id), leadScope(me))).orderBy(desc(leads.createdAt));
  const [c] = await db.select().from(customers).where(eq(customers.id, id));
  if (!c || !ls.length) notFound();
  return (<><PageHead title={c.name} text={`Customer since ${when(c.createdAt)}`} /><div className="grid gap-6 xl:grid-cols-2"><Panel title="Profile">{can(me.role, "leads:write") ? <ActionForm action={saveCustomer.bind(null, id)} className="grid gap-4 sm:grid-cols-2"><F label="Name"><input name="name" defaultValue={c.name} required className="input" /></F><F label="Company"><input name="company" defaultValue={c.company ?? ""} className="input" /></F><F label="Phone"><input name="phone" defaultValue={c.phone ?? ""} className="input" /></F><F label="Email"><input name="email" type="email" defaultValue={c.email ?? ""} className="input" /></F><div className="sm:col-span-2"><F label="Notes" hint="No medical details or passport numbers."><textarea name="notes" defaultValue={c.notes} className="input min-h-28" /></F></div></ActionForm> : <p>{c.phone} {c.email}</p>}</Panel>
    <div className="space-y-6"><Table head={["Request", "Kind", "Stage", "Received"]} empty="" rows={ls.map((l) => ({ key: l.id, cells: [<Link key="a" className="link" href={`/admin/leads/${l.id}`}>{l.ref}</Link>, label(KIND, l.kind), <Badge key="b" s={l.stage}>{label(STAGES, l.stage)}</Badge>, when(l.createdAt)] }))} />
      {can(me.role, "users:write") && <Panel title="Privacy request"><p className="text-soft">Erases this person with all their requests, quotations and bookings. This can&apos;t be undone.</p><ActionForm action={eraseCustomer.bind(null, id)} label="Erase customer" danger className="mt-4"><F label="Type DELETE to confirm"><input name="confirm" autoComplete="off" className="input" /></F></ActionForm></Panel>}</div></div></>);
}
