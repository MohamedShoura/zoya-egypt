import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { quotations } from "@/db/schema";
import { requireStaff } from "@/lib/auth";
import { findLead } from "@/lib/crm";
import { pdfResponse, quotePdf } from "@/lib/pdf";
import { isExpired, publicLines, totals } from "@/lib/quote";
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await requireStaff("quotes:read"), [q] = await (await getDb()).select().from(quotations).where(eq(quotations.id, (await params).id)), r = q && (await findLead(me, q.leadId));
  if (!r) return new Response("Not found", { status: 404 });
  const locale = q.locale === "ar" ? "ar" : "en";
  return pdfResponse(await quotePdf({ number: q.number, title: q.title, locale, currency: q.currency, validUntil: q.validUntil, status: q.status, lines: publicLines(q.lines), total: totals(q.lines).price, included: q.included, excluded: q.excluded, terms: q.terms, decidedAt: q.decidedAt, expired: isExpired(q.validUntil), customer: r.customer.name, ref: r.lead.ref }, locale), `${q.number}${q.status === "draft" ? "-draft" : ""}.pdf`);
}
