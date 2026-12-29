import type { QuoteLine } from "@/db/schema";
const r2 = (n: number) => Math.round(n * 100) / 100;
export function totals(lines: QuoteLine[]) {
  const price = r2(lines.reduce((s, l) => s + l.qty * l.price, 0));
  const cost = r2(lines.reduce((s, l) => s + l.qty * l.cost, 0));
  const profit = r2(price - cost);
  return { price, cost, profit, margin: price ? Math.round((profit / price) * 1000) / 10 : 0 };
}
/** What may leave the server for customers and for roles without margin access. */
export const publicLines = (lines: QuoteLine[]) => lines.map(({ description, qty, price }) => ({ description, qty, price }));
export const isExpired = (validUntil: string, today = new Date().toISOString().slice(0, 10)) => validUntil < today;
/** Roles without margin access send lines without costs. Keep the cost already stored for each line they kept, and never invent one. */
export function mergeLines(input: (QuoteLine & { from?: number | null })[], stored: QuoteLine[], seesCosts: boolean): QuoteLine[] {
  return input.map(({ description, qty, price, cost, from }) => ({ description, qty, price, cost: seesCosts ? cost : (from != null && stored[from]?.cost) || 0 }));
}
