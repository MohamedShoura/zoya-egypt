import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { saveBooking } from "@/app/(admin)/actions";
import { ActionForm, F, Sel } from "@/components/admin/form";
import { Badge, PageHead, Panel, money } from "@/components/admin/ui";
import { getDb } from "@/db";
import { bookings } from "@/db/schema";
import { requireStaff } from "@/lib/auth";
import { BOOKING_STATUS, findLead, label, PAYMENT_STATUS, SUPPLIER_STATUS } from "@/lib/crm";
import { can } from "@/lib/permissions";
export const metadata: Metadata = { title: "Booking" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireStaff("bookings:read"), { id } = await params, [b] = await (await getDb()).select().from(bookings).where(eq(bookings.id, id)), r = b && (await findLead(me, b.leadId));
  if (!r) notFound();
  return (<><PageHead title={`Booking ${b.ref}`} text={`${r.customer.name}, ${money(b.total, b.currency)}`}><Badge s={b.status}>{label(BOOKING_STATUS, b.status)}</Badge><Link className="btn btn-line min-h-11" href={`/admin/leads/${b.leadId}`}>Open lead</Link>{b.quotationId && can(me.role, "quotes:read") && <Link className="btn btn-line min-h-11" href={`/admin/quotes/${b.quotationId}`}>Open quotation</Link>}</PageHead>
    <Panel className="max-w-3xl">{can(me.role, "bookings:write") ? <ActionForm action={saveBooking.bind(null, id)} className="grid gap-5 sm:grid-cols-3"><F label="Booking"><Sel name="status" value={b.status} options={BOOKING_STATUS} /></F><F label="Payment"><Sel name="paymentStatus" value={b.paymentStatus} options={PAYMENT_STATUS} /></F><F label="Suppliers"><Sel name="supplierStatus" value={b.supplierStatus} options={SUPPLIER_STATUS} /></F><F label="Starts"><input type="date" name="startDate" defaultValue={b.startDate ?? ""} className="input min-h-11" /></F><F label="Ends"><input type="date" name="endDate" defaultValue={b.endDate ?? ""} className="input min-h-11" /></F><div className="sm:col-span-3"><F label="Operational notes" hint="No card or passport numbers."><textarea name="notes" defaultValue={b.notes} className="input min-h-36" /></F></div></ActionForm> : <dl className="facts"><dt>Payment</dt><dd>{label(PAYMENT_STATUS, b.paymentStatus)}</dd><dt>Suppliers</dt><dd>{label(SUPPLIER_STATUS, b.supplierStatus)}</dd><dt>Notes</dt><dd>{b.notes || "–"}</dd></dl>}</Panel></>);
}
