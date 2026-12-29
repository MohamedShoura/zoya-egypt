import { requireStaff } from "@/lib/auth";
import { findLead } from "@/lib/crm";
import { SITE_URL } from "@/lib/site";
const esc = (s: string) => s.replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n");
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const r = await findLead(await requireStaff("leads:read"), (await params).id);
  if (!r?.lead.followUpAt) return new Response("No reminder set", { status: 404 });
  const z = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, ""), at = r.lead.followUpAt;
  const body = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//ZOYA Egypt//CRM//EN", "BEGIN:VEVENT", `UID:${r.lead.id}@zoyaeg.com`, `DTSTAMP:${z(new Date())}`, `DTSTART:${z(at)}`, `DTEND:${z(new Date(+at + 18e5))}`, `SUMMARY:${esc(`Follow up with ${r.customer.name} (${r.lead.ref})`)}`, `URL:${SITE_URL}/admin/leads/${r.lead.id}`, "END:VEVENT", "END:VCALENDAR", ""].join("\r\n");
  return new Response(body, { headers: { "content-type": "text/calendar; charset=utf-8", "content-disposition": `attachment; filename="${r.lead.ref}.ics"`, "cache-control": "private, no-store" } });
}
