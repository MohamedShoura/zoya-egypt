"use server";
import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { and, count, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import sharp from "sharp";
import { z } from "zod";
import { getDb } from "@/db";
import { activities, bookings, content, customers, events, flags, leads, media, quotations, sessions, settings, users } from "@/db/schema";
import { UI, type Key } from "@/dict/ui";
import { record } from "@/lib/audit";
import { endSession, requireStaff, startSession } from "@/lib/auth";
import { CONTENT_TYPES, SCHEMAS, type ContentType } from "@/lib/content-types";
import { BOOKING_STATUS, findLead, PAYMENT_STATUS, SUPPLIER_STATUS, VERIFICATION } from "@/lib/crm";
import { hashPassword, newToken, shortRef, verifyPassword } from "@/lib/crypto";
import { LOST_REASONS, STAGES } from "@/lib/leads";
import { can, ROLES } from "@/lib/permissions";
import { mergeLines, totals } from "@/lib/quote";
import { allow, forgive } from "@/lib/rate-limit";
import { DEFAULT_SETTINGS } from "@/lib/settings";
import { UPLOAD_DIR, UPLOAD_URL } from "@/lib/uploads";

export type Result = { ok?: string; error?: string } | null;
const s = (f: FormData, k: string, max = 4000) => String(f.get(k) ?? "").trim().slice(0, max);
const day = (v: string) => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);
const refresh = () => revalidatePath("/admin", "layout");
const site = () => { revalidatePath("/", "layout"); };

/* ---------- Sign in ---------- */
export async function staffLogin(_: Result, f: FormData): Promise<Result> {
  const email = s(f, "email", 160).toLowerCase(), password = String(f.get("password") ?? "").slice(0, 200);
  if (!(await allow("staff", 10, 900)) || !(await allow("staff-mail", 10, 900, email))) return { error: "Too many attempts. Wait 15 minutes and try again." };
  const [u] = await (await getDb()).select().from(users).where(eq(users.email, email));
  // Hash for unknown e-mails too, so response time does not reveal who works here.
  const ok = u ? await verifyPassword(password, u.passwordHash) : (await hashPassword(password), false);
  if (!ok || !u?.active) { await record({ name: "visitor" }, "login.failed", "user", u?.id); return { error: "That email and password don't match an active staff account." }; }
  await forgive("staff-mail", email);
  await startSession("staff", u.id);
  await record(u, "login", "user", u.id);
  redirect("/admin");
}
export async function staffLogout() { await endSession("staff"); redirect("/admin/login"); }
export async function changePassword(_: Result, f: FormData): Promise<Result> {
  const me = await requireStaff(), db = await getDb(), next = String(f.get("next") ?? "");
  if (next.length < 12 || next.length > 200) return { error: "Use at least 12 characters." };
  if (!(await allow("staff-pw", 10, 900, me.id))) return { error: "Too many attempts. Wait 15 minutes." };
  const [u] = await db.select().from(users).where(eq(users.id, me.id));
  if (!(await verifyPassword(String(f.get("current") ?? ""), u.passwordHash))) return { error: "The current password is wrong." };
  await db.update(users).set({ passwordHash: await hashPassword(next) }).where(eq(users.id, me.id));
  await db.delete(sessions).where(and(eq(sessions.kind, "staff"), eq(sessions.subjectId, me.id)));
  await startSession("staff", me.id);
  await record(me, "password.changed", "user", me.id);
  return { ok: "Password changed. Other devices were signed out." };
}

/* ---------- Leads and customers ---------- */
export async function updateLead(id: string, _: Result, f: FormData): Promise<Result> {
  const me = await requireStaff("leads:write"), db = await getDb(), found = await findLead(me, id);
  if (!found) return { error: "You don't have access to this lead." };
  const stage = s(f, "stage"), reason = s(f, "lostReason"), old = found.lead;
  if (!(stage in STAGES)) return { error: "Choose a stage." };
  if (stage === "lost" && !LOST_REASONS.includes(reason)) return { error: "Choose why the lead was lost." };
  if (stage === "won" && old.stage !== "won") {
    const [b] = await db.select({ id: bookings.id }).from(bookings).where(and(eq(bookings.leadId, id), eq(bookings.status, "confirmed")));
    if (!b) return { error: "A lead becomes Confirmed when its booking is confirmed. Update the booking first." };
  }
  const assignedTo = s(f, "assignedTo") || null;
  if (assignedTo && assignedTo !== me.id && !can(me.role, "leads:all")) return { error: "You can assign leads to yourself only." };
  if (assignedTo && !(await db.select({ id: users.id }).from(users).where(and(eq(users.id, assignedTo), eq(users.active, true)))).length) return { error: "That person is not an active user." };
  const at = s(f, "followUpAt"), followUpAt = at ? new Date(`${at}:00Z`) : null;
  if (followUpAt && isNaN(+followUpAt)) return { error: "Check the reminder date." };
  await db.update(leads).set({ stage, lostReason: stage === "lost" ? reason : null, assignedTo, followUpAt }).where(eq(leads.id, id));
  const say = [stage !== old.stage && `Stage: ${STAGES[old.stage as keyof typeof STAGES]} to ${STAGES[stage as keyof typeof STAGES]}${stage === "lost" ? ` (${reason})` : ""}`, assignedTo !== old.assignedTo && "Assignment changed", String(followUpAt ?? "") !== String(old.followUpAt ?? "") && (followUpAt ? `Reminder set for ${at.replace("T", " ")} UTC` : "Reminder cleared")].filter(Boolean).join(". ");
  if (say) { await db.insert(activities).values({ leadId: id, type: "stage", body: say, userId: me.id }); await record(me, "lead.updated", "lead", id, { change: say }); }
  refresh();
  return { ok: "Saved" };
}
export async function addNote(id: string, _: Result, f: FormData): Promise<Result> {
  const me = await requireStaff("leads:write"), body = s(f, "body"), type = s(f, "type");
  if (!(await findLead(me, id))) return { error: "You don't have access to this lead." };
  if (!body) return { error: "Write something first." };
  await (await getDb()).insert(activities).values({ leadId: id, type: ["note", "call", "message", "meeting"].includes(type) ? type : "note", body, userId: me.id });
  refresh();
  return { ok: "Added" };
}
export async function saveCustomer(id: string, _: Result, f: FormData): Promise<Result> {
  const me = await requireStaff("leads:write"), db = await getDb();
  if (!(await canSeeCustomer(me, id))) return { error: "You don't have access to this customer." };
  const name = s(f, "name", 120), email = s(f, "email", 160).toLowerCase();
  if (name.length < 2) return { error: "Enter a name." };
  if (email && !z.email().safeParse(email).success) return { error: "Check the email address." };
  await db.update(customers).set({ name, email: email || null, phone: s(f, "phone", 40).replace(/[^\d+]/g, "") || null, company: s(f, "company", 160) || null, notes: s(f, "notes") }).where(eq(customers.id, id));
  await record(me, "customer.updated", "customer", id);
  refresh();
  return { ok: "Saved" };
}
async function canSeeCustomer(me: Awaited<ReturnType<typeof requireStaff>>, id: string) {
  if (can(me.role, "leads:all")) return true;
  for (const l of await (await getDb()).select({ id: leads.id }).from(leads).where(eq(leads.customerId, id))) if (await findLead(me, l.id)) return true;
  return false;
}
/** Privacy requests: removes the person and everything attached to them. Administrators only. */
export async function eraseCustomer(id: string, _: Result, f: FormData): Promise<Result> {
  const me = await requireStaff("users:write"), db = await getDb();
  if (s(f, "confirm") !== "DELETE") return { error: "Type DELETE to confirm." };
  await db.transaction(async (tx) => { await tx.delete(leads).where(eq(leads.customerId, id)); await tx.delete(customers).where(eq(customers.id, id)); });
  await record(me, "customer.erased", "customer", id);
  refresh();
  redirect("/admin/customers");
}

/* ---------- Quotations ---------- */
const Line = z.object({ description: z.string().trim().min(1).max(300), qty: z.number().positive().max(100000), price: z.number().min(0).max(1e9), cost: z.number().min(0).max(1e9).default(0), from: z.number().int().nullable().optional() });
export async function createQuote(leadId: string) {
  const me = await requireStaff("quotes:write"), found = await findLead(me, leadId);
  if (!found) redirect("/admin/denied");
  const db = await getDb();
  const [q] = await db.insert(quotations).values({ number: shortRef("Q"), token: newToken(), leadId, title: found.lead.locale === "ar" ? "عرض سعر رحلتك" : "Your journey quotation", locale: found.lead.locale, validUntil: new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10), createdBy: me.id, isDemo: found.lead.isDemo }).returning();
  await db.insert(activities).values({ leadId, type: "quote", body: `Quotation ${q.number} started`, userId: me.id });
  await record(me, "quote.created", "quotation", q.id);
  redirect(`/admin/quotes/${q.id}`);
}
async function quoteFor(perm: "quotes:write" | "quotes:read", id: string) {
  const me = await requireStaff(perm), [q] = await (await getDb()).select().from(quotations).where(eq(quotations.id, id));
  return { me, q: q && (await findLead(me, q.leadId)) ? q : null };
}
export async function saveQuote(id: string, _: Result, f: FormData): Promise<Result> {
  const { me, q } = await quoteFor("quotes:write", id), db = await getDb();
  if (!q) return { error: "You don't have access to this quotation." };
  if (q.status !== "draft") return { error: "Only a draft can be edited. Choose “Revise” first." };
  let raw: unknown; try { raw = JSON.parse(s(f, "lines", 60000)); } catch { raw = null; }
  const lines = z.array(Line).max(80).safeParse(raw);
  if (!lines.success) return { error: "Every line needs a description, a quantity above zero and a price." };
  const title = s(f, "title", 200), validUntil = day(s(f, "validUntil")), currency = s(f, "currency", 3);
  if (!title || !validUntil || !/^[A-Z]{3}$/.test(currency)) return { error: "Fill in the title, currency and validity date." };
  await db.update(quotations).set({ title, validUntil, currency, locale: s(f, "locale") === "ar" ? "ar" : "en", lines: mergeLines(lines.data, q.lines, can(me.role, "margins:read")), included: s(f, "included"), excluded: s(f, "excluded"), terms: s(f, "terms") }).where(eq(quotations.id, id));
  await record(me, "quote.saved", "quotation", id);
  refresh();
  return { ok: "Draft saved" };
}
export async function sendQuote(id: string, _: Result, _f: FormData): Promise<Result> {
  const { me, q } = await quoteFor("quotes:write", id), db = await getDb();
  if (!q || q.status !== "draft") return { error: "Only a draft can be released." };
  if (!q.lines.length || totals(q.lines).price <= 0) return { error: "Add at least one priced line and save first." };
  if (q.validUntil < new Date().toISOString().slice(0, 10)) return { error: "The validity date has passed." };
  await db.update(quotations).set({ status: "sent", decidedAt: null }).where(eq(quotations.id, id));
  const [l] = await db.select({ stage: leads.stage }).from(leads).where(eq(leads.id, q.leadId));
  if (["new", "contacted", "qualified"].includes(l.stage)) await db.update(leads).set({ stage: "proposal" }).where(eq(leads.id, q.leadId));
  await db.insert(activities).values({ leadId: q.leadId, type: "quote", body: `Quotation ${q.number} released to the customer link`, userId: me.id });
  await record(me, "quote.sent", "quotation", id);
  refresh();
  return { ok: "The customer link is live. Send it by WhatsApp or email." };
}
export async function reviseQuote(id: string, _: Result, _f: FormData): Promise<Result> {
  const { me, q } = await quoteFor("quotes:write", id), db = await getDb();
  if (!q) return { error: "You don't have access to this quotation." };
  if ((await db.select({ id: bookings.id }).from(bookings).where(eq(bookings.quotationId, id))).length) return { error: "A booking uses this quotation. Create a new one instead." };
  await db.update(quotations).set({ status: "draft", decidedAt: null }).where(eq(quotations.id, id));
  await db.insert(activities).values({ leadId: q.leadId, type: "quote", body: `Quotation ${q.number} withdrawn for changes`, userId: me.id });
  await record(me, "quote.revised", "quotation", id);
  refresh();
  return { ok: "Back to draft. The customer link is off until you release it again." };
}

/* ---------- Bookings ---------- */
export async function createBooking(quoteId: string, _: Result, _f: FormData): Promise<Result> {
  const { me, q } = await quoteFor("quotes:read", quoteId), db = await getDb();
  if (!can(me.role, "bookings:write")) return { error: "Your role can't create bookings." };
  if (!q || q.status !== "approved") return { error: "The customer has to approve the quotation first." };
  const [there] = await db.select().from(bookings).where(eq(bookings.quotationId, quoteId));
  let id = there?.id;
  if (!id) {
    const [l] = await db.select().from(leads).where(eq(leads.id, q.leadId));
    [{ id }] = await db.insert(bookings).values({ ref: shortRef("B"), leadId: q.leadId, quotationId: q.id, currency: q.currency, total: totals(q.lines).price, startDate: l.startDate, endDate: l.endDate, isDemo: q.isDemo }).returning({ id: bookings.id });
    await db.insert(activities).values({ leadId: q.leadId, type: "booking", body: "Booking request opened. Nothing is reserved yet.", userId: me.id });
    await record(me, "booking.created", "booking", id);
  }
  redirect(`/admin/bookings/${id}`);
}
export async function saveBooking(id: string, _: Result, f: FormData): Promise<Result> {
  const me = await requireStaff("bookings:write"), db = await getDb();
  const [b] = await db.select().from(bookings).where(eq(bookings.id, id));
  if (!b || !(await findLead(me, b.leadId))) return { error: "Booking not found." };
  const status = s(f, "status"), paymentStatus = s(f, "paymentStatus"), supplierStatus = s(f, "supplierStatus"), startDate = day(s(f, "startDate")), endDate = day(s(f, "endDate"));
  if (!(status in BOOKING_STATUS) || !(paymentStatus in PAYMENT_STATUS) || !(supplierStatus in SUPPLIER_STATUS)) return { error: "Check the statuses." };
  if (["confirmed", "completed"].includes(status) && supplierStatus !== "confirmed") return { error: "Suppliers must be confirmed before the booking can be." };
  if (startDate && endDate && endDate < startDate) return { error: "The end date is before the start date." };
  await db.update(bookings).set({ status, paymentStatus, supplierStatus, startDate, endDate, notes: s(f, "notes") }).where(eq(bookings.id, id));
  if (status === "confirmed" && b.status !== "confirmed") {
    await db.update(leads).set({ stage: "won", lostReason: null }).where(eq(leads.id, b.leadId));
    if (!b.isDemo) await db.insert(events).values({ name: "booking_confirmed", path: "", source: "crm" });
  }
  const say = [status !== b.status && `status ${status}`, paymentStatus !== b.paymentStatus && `payment ${paymentStatus}`, supplierStatus !== b.supplierStatus && `suppliers ${supplierStatus}`].filter(Boolean).join(", ");
  if (say) await db.insert(activities).values({ leadId: b.leadId, type: "booking", body: `Booking ${b.ref}: ${say}`, userId: me.id });
  await record(me, "booking.updated", "booking", id, { change: say });
  refresh();
  return { ok: "Saved" };
}

/* ---------- Content ---------- */
export async function saveContent(type: string, id: string | null, input: { slug: string; status: string; verification: string; sort: number; data: unknown }): Promise<Result & { id?: string; fields?: Record<string, string> }> {
  const me = await requireStaff("content:write");
  if (!CONTENT_TYPES.includes(type as ContentType)) return { error: "Unknown content type." };
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(input.slug) || input.slug.length > 80) return { error: "The web address may use small letters, numbers and hyphens.", fields: { slug: "Small letters, numbers and hyphens only" } };
  if (!["draft", "published"].includes(input.status) || !(input.verification in VERIFICATION)) return { error: "Check the publishing settings." };
  const p = SCHEMAS[type as ContentType].safeParse(input.data);
  if (!p.success) return { error: "Some fields need attention.", fields: Object.fromEntries(p.error.issues.map((i) => [String(i.path[0]), i.message])) };
  if (type === "testimonial" && input.status === "published" && !(p.data as { permission: boolean }).permission) return { error: "A testimonial can be published only with the customer's written permission." };
  const db = await getDb(), row = { slug: input.slug, status: input.status, verification: input.verification, sort: Math.trunc(Number(input.sort)) || 0, data: p.data as Record<string, unknown>, updatedBy: me.id };
  const [clash] = await db.select({ id: content.id }).from(content).where(and(eq(content.type, type), eq(content.slug, input.slug)));
  if (clash && clash.id !== id) return { error: "Another item already uses this web address.", fields: { slug: "Already in use" } };
  const [r] = id ? await db.update(content).set(row).where(and(eq(content.id, id), eq(content.type, type))).returning({ id: content.id }) : await db.insert(content).values({ type, ...row }).returning({ id: content.id });
  if (!r) return { error: "This item no longer exists." };
  await record(me, id ? "content.updated" : "content.created", type, r.id, { slug: input.slug, status: input.status });
  site();
  return { ok: input.status === "published" ? "Saved and live" : "Draft saved", id: r.id };
}
export async function deleteContent(type: string, id: string, _: Result, f: FormData): Promise<Result> {
  const me = await requireStaff("content:write");
  if (s(f, "confirm") !== "DELETE") return { error: "Type DELETE to confirm." };
  const [r] = await (await getDb()).delete(content).where(and(eq(content.id, id), eq(content.type, type))).returning();
  if (r) await record(me, "content.deleted", type, id, { slug: r.slug, data: r.data });
  site();
  redirect(`/admin/content/${type}`);
}
export async function uploadMedia(_: Result, f: FormData): Promise<Result> {
  const me = await requireStaff("content:write"), file = f.get("file"), en = s(f, "altEn", 200), ar = s(f, "altAr", 200), credit = s(f, "credit", 200), license = s(f, "license", 200);
  if (!(file instanceof File) || !file.size) return { error: "Choose a photo." };
  if (file.size > 7.5e6) return { error: "The photo is larger than 7.5 MB." };
  if (!en) return { error: "Describe the photo in English." };
  if (!credit || !license) return { error: "Say who took the photo and what allows ZOYA to use it." };
  let img; try { img = await sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 6e7 }).rotate().resize(2000, 2000, { fit: "inside", withoutEnlargement: true }).jpeg({ quality: 80, mozjpeg: true }).toBuffer({ resolveWithObject: true }); } catch { return { error: "That file isn't a photo we can read. Use JPG, PNG or WebP." }; }
  const name = `${randomUUID()}.jpg`;
  await mkdir(UPLOAD_DIR, { recursive: true });
  await writeFile(path.join(UPLOAD_DIR, name), img.data);
  const [m] = await (await getDb()).insert(media).values({ path: UPLOAD_URL + name, alt: { en, ar: ar || en }, credit, license, width: img.info.width, height: img.info.height }).returning();
  await record(me, "media.uploaded", "media", m.id, { path: m.path });
  site();
  return { ok: "Photo added" };
}
export async function saveMedia(id: string, _: Result, f: FormData): Promise<Result> {
  const me = await requireStaff("content:write"), db = await getDb();
  if (s(f, "do") === "delete") {
    const [m] = await db.select().from(media).where(eq(media.id, id));
    if (!m?.path.startsWith(UPLOAD_URL)) return { error: "Photos that ship with the site can't be deleted here." };
    const used = (await db.select({ slug: content.slug, data: content.data }).from(content)).filter((c) => JSON.stringify(c.data).includes(m.path));
    if (used.length) return { error: `Still used by: ${used.map((u) => u.slug).join(", ")}` };
    await db.delete(media).where(eq(media.id, id));
    await unlink(path.join(UPLOAD_DIR, path.basename(m.path))).catch(() => {});
    await record(me, "media.deleted", "media", id, { path: m.path });
    refresh();
    return { ok: "Deleted" };
  }
  const en = s(f, "altEn", 200);
  if (!en) return { error: "Describe the photo in English." };
  await db.update(media).set({ alt: { en, ar: s(f, "altAr", 200) || en }, credit: s(f, "credit", 200), license: s(f, "license", 200) }).where(eq(media.id, id));
  await record(me, "media.updated", "media", id);
  site();
  return { ok: "Saved" };
}
export async function saveTranslations(_: Result, f: FormData): Promise<Result> {
  const me = await requireStaff("content:write"), db = await getDb();
  const [r] = await db.select().from(settings).where(eq(settings.key, "translations"));
  const all = { ...((r?.value ?? {}) as Record<string, { en?: string; ar?: string }>) }, changed: string[] = [];
  for (const [name, v] of f) {
    const [l, k] = [name.slice(0, 2) as "en" | "ar", name.slice(3) as Key];
    if (!(k in UI) || !["en", "ar"].includes(l)) continue;
    const text = String(v).trim().slice(0, 1000), base = UI[k][l], holes = (x: string) => (x.match(/\{\w+\}/g) ?? []).sort().join();
    if (text && holes(text) !== holes(base)) return { error: `Keep the parts in braces for “${UI[k].en}”: ${holes(base) || "none"}` };
    const next = { ...all[k] };
    if (!text || text === base) delete next[l]; else next[l] = text;
    if (JSON.stringify(next) !== JSON.stringify(all[k] ?? {})) changed.push(k);
    if (Object.keys(next).length) all[k] = next; else delete all[k];
  }
  await db.insert(settings).values({ key: "translations", value: all }).onConflictDoUpdate({ target: settings.key, set: { value: all, updatedAt: new Date() } });
  if (changed.length) await record(me, "translations.saved", "settings", "translations", { keys: changed });
  site();
  return { ok: changed.length ? `${changed.length} changed` : "Nothing changed" };
}

/* ---------- Settings, activation, users ---------- */
export async function saveSettings(key: string, _: Result, f: FormData): Promise<Result> {
  const own = key === "home" || key === "navigation" || key === "seo";
  const me = await requireStaff(own ? "content:write" : "settings:write"), db = await getDb();
  const base = (DEFAULT_SETTINGS as Record<string, Record<string, string | boolean>>)[key];
  if (!base) return { error: "Unknown setting." };
  if (key === "seo" && !can(me.role, "settings:write") && f.has("allowIndexing")) f.delete("allowIndexing");
  const [old] = await db.select().from(settings).where(eq(settings.key, key));
  const value: Record<string, string | boolean> = {};
  for (const [k, d] of Object.entries(base)) value[k] = typeof d === "boolean" ? f.get(k) === "on" : s(f, k, 600);
  if (key === "seo" && !can(me.role, "settings:write")) value.allowIndexing = Boolean(old?.value.allowIndexing);
  if (key === "contact" && (!z.email().safeParse(value.email).success || String(value.whatsapp).replace(/\D/g, "").length < 8)) return { error: "Check the email address and the WhatsApp number." };
  if (key === "social") for (const v of Object.values(value)) if (v && !/^https:\/\//.test(String(v))) return { error: "Links must start with https://" };
  await db.insert(settings).values({ key, value }).onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: new Date() } });
  await record(me, "settings.saved", "settings", key, { before: old?.value ?? null });
  site();
  return { ok: "Saved and live" };
}
export async function saveFlag(key: string, _: Result, f: FormData): Promise<Result> {
  const me = await requireStaff("flags:write"), enabled = f.get("enabled") === "on", note = s(f, "note", 400), db = await getDb();
  const [old] = await db.select().from(flags).where(eq(flags.key, key));
  if (!old) return { error: "Unknown switch." };
  if (enabled && !old.enabled && note.length < 5) return { error: "Write who confirmed this service before switching it on." };
  await db.update(flags).set({ enabled, note }).where(eq(flags.key, key));
  await record(me, enabled ? "service.on" : "service.off", "flag", key, { note });
  site();
  return { ok: enabled ? "On. Publish its page under Services if it is still a draft." : "Off" };
}
export async function createUser(_: Result, f: FormData): Promise<Result> {
  const me = await requireStaff("users:write"), email = s(f, "email", 160).toLowerCase(), name = s(f, "name", 120), role = s(f, "role"), db = await getDb();
  if (name.length < 2 || !z.email().safeParse(email).success || !(role in ROLES)) return { error: "Enter a name, a valid email and a role." };
  if ((await db.select({ id: users.id }).from(users).where(eq(users.email, email))).length) return { error: "Someone already uses this email." };
  const password = newToken(12);
  const [u] = await db.insert(users).values({ email, name, role, passwordHash: await hashPassword(password) }).returning();
  await record(me, "user.created", "user", u.id, { role });
  refresh();
  return { ok: `Temporary password, shown once: ${password}` };
}
export async function updateUser(id: string, _: Result, f: FormData): Promise<Result> {
  const me = await requireStaff("users:write"), db = await getDb(), role = s(f, "role"), active = f.get("active") === "on", reset = s(f, "do") === "reset";
  const [u] = await db.select().from(users).where(eq(users.id, id));
  if (!u) return { error: "User not found." };
  if (reset) {
    const password = newToken(12);
    await db.update(users).set({ passwordHash: await hashPassword(password) }).where(eq(users.id, id));
    await db.delete(sessions).where(and(eq(sessions.kind, "staff"), eq(sessions.subjectId, id)));
    await record(me, "user.password-reset", "user", id);
    return { ok: `New temporary password, shown once: ${password}` };
  }
  if (!(role in ROLES)) return { error: "Choose a role." };
  if (u.role === "admin" && (role !== "admin" || !active)) {
    const [{ n }] = await db.select({ n: count() }).from(users).where(and(eq(users.role, "admin"), eq(users.active, true), ne(users.id, id)));
    if (!n) return { error: "This is the last active administrator." };
  }
  await db.update(users).set({ role, active }).where(eq(users.id, id));
  if (!active) await db.delete(sessions).where(and(eq(sessions.kind, "staff"), eq(sessions.subjectId, id)));
  await record(me, "user.updated", "user", id, { role, active });
  refresh();
  return { ok: "Saved" };
}
