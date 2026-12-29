/** Pure calculations behind the dashboard, so they can be tested against known records. */
export type LeadRow = { id: string; stage: string; source: string; kind: string; destinations: string[]; journeySlug: string | null; assignedTo: string | null; lostReason: string | null; createdAt: Date };
export type BookingRow = { leadId: string; status: string; currency: string; total: number; journeySlug: string | null };
const EARNED = ["confirmed", "completed"];
const QUALIFIED = ["qualified", "proposal", "followup", "negotiation", "won"];
export const tally = (keys: string[]) => Object.entries(keys.reduce<Record<string, number>>((a, k) => ({ ...a, [k]: (a[k] ?? 0) + 1 }), {})).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
export function metrics(leads: LeadRow[], bookings: BookingRow[]) {
  const earned = bookings.filter((b) => EARNED.includes(b.status));
  const won = new Set(earned.map((b) => b.leadId));
  // Currencies are never added together: each has its own total.
  const revenue = Object.entries(earned.reduce<Record<string, { sum: number; n: number }>>((a, b) => { const c = (a[b.currency] ??= { sum: 0, n: 0 }); c.sum += b.total; c.n++; return a; }, {})).map(([currency, { sum, n }]) => ({ currency, sum: Math.round(sum * 100) / 100, average: Math.round((sum / n) * 100) / 100 }));
  return {
    leads: leads.length, qualified: leads.filter((l) => QUALIFIED.includes(l.stage)).length, requests: bookings.filter((b) => b.status !== "cancelled").length, confirmed: earned.length, revenue,
    conversion: leads.length ? Math.round((leads.filter((l) => won.has(l.id)).length / leads.length) * 1000) / 10 : null,
    lost: leads.filter((l) => l.stage === "lost").length, lostReasons: tally(leads.filter((l) => l.stage === "lost").map((l) => l.lostReason || "Not recorded")),
    destinations: tally(leads.flatMap((l) => l.destinations)), journeys: tally(leads.flatMap((l) => l.journeySlug ?? [])), sources: tally(leads.map((l) => l.source)), stages: Object.fromEntries(tally(leads.map((l) => l.stage))),
    people: Object.entries(leads.reduce<Record<string, { n: number; won: number }>>((a, l) => { const p = (a[l.assignedTo ?? ""] ??= { n: 0, won: 0 }); p.n++; if (won.has(l.id)) p.won++; return a; }, {})),
  };
}
