import { desc } from "drizzle-orm";
import { getDb } from "@/db";
import { subscribers } from "@/db/schema";
import { record } from "@/lib/audit";
import { requireStaff } from "@/lib/auth";
export async function GET() {
  const me = await requireStaff("settings:write"), rows = await (await getDb()).select().from(subscribers).orderBy(desc(subscribers.createdAt));
  await record(me, "subscribers.exported", "subscribers", null, { count: rows.length });
  // A leading apostrophe stops spreadsheet programs from running a cell as a formula.
  const cell = (v: string) => `"${(/^[=+\-@]/.test(v) ? "'" : "") + v.replace(/"/g, '""')}"`;
  return new Response(["email,language,joined", ...rows.map((r) => [r.email, r.locale, r.createdAt.toISOString()].map(cell).join(","))].join("\n"), { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="zoya-newsletter.csv"', "cache-control": "private, no-store" } });
}
