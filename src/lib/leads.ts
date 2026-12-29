import "server-only";
import { and, eq, or } from "drizzle-orm";
import { getDb } from "@/db";
import { activities, customers, leads } from "@/db/schema";
import { newToken, shortRef } from "./crypto";
import { notifyNewLead } from "./integrations/outbound";
import type { LeadInput } from "./lead-schema";

export const STAGES = { new: "New", contacted: "Contacted", qualified: "Qualified", proposal: "Proposal sent", followup: "Follow-up", negotiation: "Negotiation", won: "Confirmed", lost: "Lost" } as const;
export type Stage = keyof typeof STAGES;
export const LOST_REASONS = ["Price", "Dates not available", "Chose another company", "No reply", "Trip cancelled", "Service not offered", "Other"];

/** Creates the CRM record for every public form. One customer profile per e-mail or phone. */
export async function createLead(i: LeadInput, extra: { accountId?: string | null; source?: string } = {}) {
  const db = await getDb();
  const email = i.contact.email?.toLowerCase() || null;
  const phone = i.contact.phone?.replace(/[^\d+]/g, "") || null;
  const lead = await db.transaction(async (tx) => {
    const match = [email && eq(customers.email, email), phone && eq(customers.phone, phone)].filter((x) => !!x);
    let [c] = match.length ? await tx.select().from(customers).where(and(or(...match), eq(customers.isDemo, false))).limit(1) : [];
    if (!c) [c] = await tx.insert(customers).values({ name: i.contact.name, email, phone, company: i.contact.company || null, locale: i.locale }).returning();
    const [ld] = await tx.insert(leads).values({
      ref: shortRef("ZE"), token: newToken(), kind: i.kind, customerId: c.id, accountId: extra.accountId ?? null, locale: i.locale, source: extra.source || "direct",
      destinations: i.destinations, journeySlug: i.journey || null, startDate: i.startDate || null, endDate: i.endDate || null, travellers: i.travellers ?? null, budget: i.budget || null, details: { ...i.details, contactName: i.contact.name, prefers: i.contact.prefers },
    }).returning();
    await tx.insert(activities).values({ leadId: ld.id, type: "system", body: `Request received from the website (${i.kind})` });
    return ld;
  });
  // A failing integration must never lose or delay the enquiry: it is already stored.
  void notifyNewLead({ ref: lead.ref, kind: lead.kind, locale: lead.locale, destinations: lead.destinations, journey: lead.journeySlug, travellers: lead.travellers, startDate: lead.startDate, name: i.contact.name, email, phone }).catch((e) => console.error("lead notification failed", e instanceof Error ? e.message : e));
  return lead;
}
