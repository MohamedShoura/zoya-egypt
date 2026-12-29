import "server-only";
import { and, eq, isNull, or, type SQL } from "drizzle-orm";
import { getDb } from "@/db";
import { customers, leads } from "@/db/schema";
import type { Staff } from "./auth";
import { can } from "./permissions";

/** Consultants see leads assigned to them or to nobody. Managers, operations and administrators see all. */
export const leadScope = (u: Staff): SQL | undefined => (can(u.role, "leads:all") ? undefined : or(eq(leads.assignedTo, u.id), isNull(leads.assignedTo)));
export async function findLead(u: Staff, id: string) {
  const [r] = await (await getDb()).select({ lead: leads, customer: customers }).from(leads).innerJoin(customers, eq(customers.id, leads.customerId)).where(and(eq(leads.id, id), leadScope(u)));
  return r ?? null;
}
export const BOOKING_STATUS = { requested: "Requested", reserved: "Reserved", confirmed: "Confirmed", completed: "Completed", cancelled: "Cancelled" } as const;
export const PAYMENT_STATUS = { unpaid: "Unpaid", deposit: "Deposit paid", paid: "Paid in full", refunded: "Refunded" } as const;
export const SUPPLIER_STATUS = { pending: "Waiting", partial: "Partly confirmed", confirmed: "Confirmed", declined: "Declined" } as const;
export const QUOTE_STATUS = { draft: "Draft", sent: "Sent", approved: "Approved by customer", declined: "Declined by customer" } as const;
export const KIND = { trip: "Trip builder", quote: "Quotation", consultation: "Call", corporate: "Corporate", contact: "Message", concierge: "Concierge" } as const;
export { VERIFICATION } from "./verification";
export const label = (map: Record<string, string>, k: string) => map[k] ?? k;
