import type { Metadata } from "next";
import { and, desc, eq } from "drizzle-orm";
import Link from "next/link";
import { Badge, PageHead, Table, Tabs, money, when } from "@/components/admin/ui";
import { getDb } from "@/db";
import { bookings, customers, leads } from "@/db/schema";
import { requireStaff } from "@/lib/auth";
import { BOOKING_STATUS, label, leadScope, PAYMENT_STATUS, SUPPLIER_STATUS } from "@/lib/crm";
export const metadata: Metadata = { title: "Bookings" };
export default async function Page({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  const me = await requireStaff("bookings:read"), st = (await searchParams).s ?? "";
  const rows = await (await getDb()).select({ b: bookings, name: customers.name }).from(bookings).innerJoin(leads, eq(leads.id, bookings.leadId)).innerJoin(customers, eq(customers.id, leads.customerId)).where(and(leadScope(me), st ? eq(bookings.status, st) : undefined)).orderBy(desc(bookings.createdAt)).limit(300);
  return (<><PageHead title="Bookings" text="A booking opens from an approved quotation." /><Tabs on={st} items={[{ key: "", label: "All", href: "/admin/bookings" }, ...Object.entries(BOOKING_STATUS).map(([k, v]) => ({ key: k, label: v, href: `/admin/bookings?s=${k}` }))]} /><Table head={["Reference", "Customer", "Travel", "Total", "Booking", "Payment", "Suppliers"]} empty="No bookings here yet." rows={rows.map(({ b, name }) => ({ key: b.id, cells: [<Link key="a" className="link" href={`/admin/bookings/${b.id}`}>{b.ref}</Link>, name, when(b.startDate), money(b.total, b.currency), <Badge key="b" s={b.status}>{label(BOOKING_STATUS, b.status)}</Badge>, <Badge key="c" s={b.paymentStatus}>{label(PAYMENT_STATUS, b.paymentStatus)}</Badge>, <Badge key="d" s={b.supplierStatus}>{label(SUPPLIER_STATUS, b.supplierStatus)}</Badge>] }))} /></>);
}
