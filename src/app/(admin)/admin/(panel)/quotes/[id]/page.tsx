import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createBooking, reviseQuote, saveQuote, sendQuote } from "@/app/(admin)/actions";
import { ActionForm, CopyLink } from "@/components/admin/form";
import { QuoteForm } from "@/components/admin/quote-form";
import { Badge, PageHead, Panel, Table, money, when } from "@/components/admin/ui";
import { getDb } from "@/db";
import { bookings, quotations } from "@/db/schema";
import { requireStaff } from "@/lib/auth";
import { findLead, label, QUOTE_STATUS } from "@/lib/crm";
import { can } from "@/lib/permissions";
import { publicLines, totals } from "@/lib/quote";
import { SITE_URL } from "@/lib/site";
export const metadata: Metadata = { title: "Quotation" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireStaff("quotes:read"), { id } = await params, db = await getDb();
  const [q] = await db.select().from(quotations).where(eq(quotations.id, id)), r = q && (await findLead(me, q.leadId));
  if (!r) notFound();
  const [b] = await db.select().from(bookings).where(eq(bookings.quotationId, id));
  const m = can(me.role, "margins:read"), edit = can(me.role, "quotes:write"), t = totals(q.lines), link = `${SITE_URL}/${q.locale}/quote/${q.token}`, wa = r.customer.phone?.replace(/\D/g, "");
  // Costs are stripped here for roles without margin access, before anything is sent to the browser.
  const lines = m ? q.lines : publicLines(q.lines).map((l) => ({ ...l, cost: 0 }));
  return (<><PageHead title={`Quotation ${q.number}`} text={`For ${r.customer.name}, valid until ${when(q.validUntil)}`}><Badge s={q.status}>{label(QUOTE_STATUS, q.status)}</Badge><Link className="btn btn-line min-h-11" href={`/admin/leads/${q.leadId}`}>Open lead</Link><a className="btn btn-line min-h-11" href={`/admin/quotes/${id}/pdf`}>Download PDF</a></PageHead>
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.8fr_1fr]"><div>{q.status === "draft" && edit ? <Panel><QuoteForm save={saveQuote.bind(null, id)} costs={m} q={{ title: q.title, currency: q.currency, validUntil: q.validUntil, locale: q.locale, lines, included: q.included, excluded: q.excluded, terms: q.terms }} /></Panel> : <Table head={["Item", "Quantity", ...(m ? ["Supplier cost"] : []), "Price", "Total"]} empty="No lines yet." rows={lines.map((l, i) => ({ key: String(i), cells: [l.description, l.qty, ...(m ? [money(l.cost, q.currency)] : []), money(l.price, q.currency), money(l.qty * l.price, q.currency)] }))} />}</div>
      <div className="space-y-6"><Panel title="Totals"><dl className="facts"><dt>Customer pays</dt><dd>{money(t.price, q.currency)}</dd>{m && <><dt>Supplier cost</dt><dd>{money(t.cost, q.currency)}</dd><dt>Profit</dt><dd>{money(t.profit, q.currency)}</dd><dt>Margin</dt><dd>{t.margin}%</dd></>}</dl>{m && <p className="mt-3 text-[.9rem] text-soft">Cost, profit and margin never appear in the customer link or PDF.</p>}</Panel>
        <Panel title="Next step">{q.status === "draft" ? (edit ? <><p className="text-soft">Save your changes first. Releasing turns the customer link on.</p><ActionForm action={sendQuote.bind(null, id)} label="Release to customer" /></> : <p className="text-soft">Waiting for the consultant to release it.</p>)
          : <><CopyLink url={link} />{q.status === "sent" && wa && <a className="btn btn-primary mt-3 min-h-11" target="_blank" rel="noopener noreferrer" href={`https://wa.me/${wa}?text=${encodeURIComponent(q.locale === "ar" ? `مرحباً، هذا عرض السعر الخاص بك من زويا: ${link}` : `Hello, here is your quotation from ZOYA: ${link}`)}`}>Send by WhatsApp</a>}{q.decidedAt && <p className="mt-3">Customer answered {when(q.decidedAt, true)}</p>}{b ? <Link className="link mt-4 block" href={`/admin/bookings/${b.id}`}>Booking {b.ref}</Link> : <>{q.status === "approved" && can(me.role, "bookings:write") && <ActionForm action={createBooking.bind(null, id)} label="Open a booking" />}{edit && <ActionForm action={reviseQuote.bind(null, id)} label="Revise" line />}</>}</>}</Panel></div></div></>);
}
