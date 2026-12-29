import "server-only";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { activities, customers, leads, quotations } from "@/db/schema";
import { isExpired, publicLines, totals } from "./quote";

/** Customer view of a quotation. Supplier costs are removed here, before anything is rendered or serialised. */
export async function publicQuote(token: string) {
  const [r] = await (await getDb()).select({ q: quotations, name: customers.name, details: leads.details, ref: leads.ref }).from(quotations).innerJoin(leads, eq(leads.id, quotations.leadId)).innerJoin(customers, eq(customers.id, leads.customerId)).where(eq(quotations.token, token));
  if (!r || r.q.status === "draft") return null;
  const { q } = r;
  return { number: q.number, title: q.title, locale: q.locale === "ar" ? ("ar" as const) : ("en" as const), currency: q.currency, validUntil: q.validUntil, status: q.status, lines: publicLines(q.lines), total: totals(q.lines).price, included: q.included, excluded: q.excluded, terms: q.terms, decidedAt: q.decidedAt, expired: isExpired(q.validUntil), customer: (typeof r.details.contactName === "string" && r.details.contactName) || r.name, ref: r.ref };
}
export type PublicQuote = NonNullable<Awaited<ReturnType<typeof publicQuote>>>;

/** Approval records the customer's decision. It never creates or confirms a booking by itself. */
export async function decideQuote(token: string, decision: "approved" | "declined") {
  const db = await getDb();
  const [q] = await db.select().from(quotations).where(eq(quotations.token, token));
  if (!q || q.status !== "sent" || isExpired(q.validUntil)) return false;
  return db.transaction(async (tx) => {
    const r = await tx.update(quotations).set({ status: decision, decidedAt: new Date() }).where(and(eq(quotations.id, q.id), eq(quotations.status, "sent"))).returning({ id: quotations.id });
    if (!r.length) return false;
    await tx.insert(activities).values({ leadId: q.leadId, type: "quote", body: `Customer ${decision} quotation ${q.number}` });
    if (decision === "approved") await tx.update(leads).set({ stage: "negotiation", followUpAt: new Date() }).where(eq(leads.id, q.leadId));
    return true;
  });
}
