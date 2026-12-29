import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { addNote, createQuote, updateLead } from "@/app/(admin)/actions";
import { ActionForm, F, Sel } from "@/components/admin/form";
import { Badge, PageHead, Panel, money, when } from "@/components/admin/ui";
import { getDb } from "@/db";
import { activities, bookings, quotations, users } from "@/db/schema";
import { requireStaff } from "@/lib/auth";
import { BOOKING_STATUS, findLead, KIND, label, QUOTE_STATUS } from "@/lib/crm";
import { LOST_REASONS, STAGES, type Stage } from "@/lib/leads";
import { can } from "@/lib/permissions";
import { totals } from "@/lib/quote";
import { requestSummary } from "@/lib/summary";
export const metadata: Metadata = { title: "Lead" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireStaff("leads:read"), { id } = await params, r = await findLead(me, id);
  if (!r) notFound();
  const { lead: l, customer: c } = r, db = await getDb(), write = can(me.role, "leads:write");
  const [acts, staff, qs, bs, sum] = await Promise.all([db.select({ a: activities, who: users.name }).from(activities).leftJoin(users, eq(users.id, activities.userId)).where(eq(activities.leadId, id)).orderBy(desc(activities.createdAt)), db.select().from(users).where(eq(users.active, true)), db.select().from(quotations).where(eq(quotations.leadId, id)).orderBy(desc(quotations.createdAt)), db.select().from(bookings).where(eq(bookings.leadId, id)), requestSummary(l.token, "en")]);
  const wa = c.phone?.replace(/\D/g, ""), team = Object.fromEntries([["", "Not assigned"], ...staff.filter((s) => can(s.role, "leads:write") && (can(me.role, "leads:all") || s.id === me.id || s.id === l.assignedTo)).map((s) => [s.id, s.name])]);
  return (<><PageHead title={c.name} text={`${label(KIND, l.kind)} request ${l.ref}, received ${when(l.createdAt, true)}`}><Badge s={l.stage}>{STAGES[l.stage as Stage]}</Badge></PageHead>
    <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]"><div className="space-y-6">
      <Panel title="What they asked for"><dl className="facts">{(sum?.rows ?? []).map(([k, v]) => <div key={k} className="contents"><dt>{k}</dt><dd className="whitespace-pre-line" dir="auto">{v}</dd></div>)}<dt>Language</dt><dd>{l.locale === "ar" ? "Arabic" : "English"}</dd><dt>Came from</dt><dd>{l.source}</dd></dl>{sum && sum.plan.length > 0 && <p className="mt-4 text-soft">Suggested route: {sum.plan.map((p) => `${p.name} (${p.nights})`).join(", ")}</p>}<Link className="link mt-4 inline-block" target="_blank" href={`/${l.locale}/plan/${l.token}`}>Open the customer&apos;s summary</Link></Panel>
      <Panel title="Quotations"><ul className="divide-y divide-line">{qs.map((q) => <li key={q.id} className="flex flex-wrap items-center gap-4 py-3"><Link className="link" href={`/admin/quotes/${q.id}`}>{q.number}</Link><span className="me-auto">{money(totals(q.lines).price, q.currency)}</span><Badge s={q.status}>{label(QUOTE_STATUS, q.status)}</Badge></li>)}</ul>{!qs.length && <p className="text-soft">No quotation yet.</p>}{can(me.role, "quotes:write") && <form action={createQuote.bind(null, id)}><button className="btn btn-primary mt-4 min-h-11">Start a quotation</button></form>}</Panel>
      {bs.length > 0 && <Panel title="Bookings"><ul>{bs.map((b) => <li key={b.id} className="flex items-center gap-4 py-2"><Link className="link me-auto" href={`/admin/bookings/${b.id}`}>{b.ref}</Link><Badge s={b.status}>{label(BOOKING_STATUS, b.status)}</Badge></li>)}</ul></Panel>}
      <Panel title="History">{write && <ActionForm action={addNote.bind(null, id)} label="Add to history" className="mb-6 grid gap-4 sm:grid-cols-[10rem_1fr]"><F label="Type"><Sel name="type" value="note" options={{ note: "Note", call: "Call", message: "Message", meeting: "Meeting" }} /></F><F label="What happened"><textarea name="body" required maxLength={4000} className="input min-h-20" /></F></ActionForm>}<ol className="space-y-4">{acts.map(({ a, who }) => <li key={a.id} className="border-s-2 border-green ps-4"><p className="whitespace-pre-line" dir="auto">{a.body}</p><p className="text-[.9rem] text-soft">{who ?? "Website"}, {when(a.createdAt, true)}</p></li>)}</ol></Panel>
    </div><div className="space-y-6">
      <Panel title="Contact"><p className="space-y-1">{c.company && <span className="block font-semibold">{c.company}</span>}{c.phone && <a className="link flex min-h-11 items-center" href={`tel:${c.phone}`}>{c.phone}</a>}{c.email && <a className="link flex min-h-11 items-center break-all" href={`mailto:${c.email}?subject=${encodeURIComponent(`ZOYA Egypt ${l.ref}`)}`}>{c.email}</a>}<span className="block text-soft">Prefers {String((l.details as { prefers?: string }).prefers ?? "any channel")}</span></p><div className="mt-4 flex flex-wrap gap-2">{wa && <a className="btn btn-primary min-h-11" target="_blank" rel="noopener noreferrer" href={`https://wa.me/${wa}?text=${encodeURIComponent(l.locale === "ar" ? `مرحباً، معك زويا بخصوص طلبك ${l.ref}.` : `Hello, this is ZOYA about your request ${l.ref}.`)}`}>WhatsApp</a>}<Link className="btn btn-line min-h-11" href={`/admin/customers/${c.id}`}>Customer profile</Link></div></Panel>
      <Panel title="Follow-up">{write ? <ActionForm key={+l.updatedAt} action={updateLead.bind(null, id)} className="grid gap-4"><F label="Stage"><Sel name="stage" value={l.stage} options={STAGES} /></F><F label="Reason, if lost"><Sel name="lostReason" value={l.lostReason} options={{ "": "Choose", ...Object.fromEntries(LOST_REASONS.map((x) => [x, x])) }} /></F><F label="Consultant"><Sel name="assignedTo" value={l.assignedTo} options={team} /></F><F label="Reminder (UTC)"><input type="datetime-local" name="followUpAt" defaultValue={l.followUpAt?.toISOString().slice(0, 16)} className="input min-h-11" /></F></ActionForm> : <p>{STAGES[l.stage as Stage]}</p>}{l.followUpAt && <a className="link mt-4 inline-flex min-h-11 items-center" href={`/admin/leads/${id}/ics`}>Add reminder to my calendar</a>}</Panel>
    </div></div></>);
}
