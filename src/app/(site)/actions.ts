"use server";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb } from "@/db";
import { accounts, subscribers } from "@/db/schema";
import { endSession, getAccount, startSession } from "@/lib/auth";
import { converse, type ConciergeReply as Reply } from "@/lib/concierge";
import { hashPassword, verifyPassword } from "@/lib/crypto";
import { createLead } from "@/lib/leads";
import { leadSchema, type LeadDraft } from "@/lib/lead-schema";
import { isLocale } from "@/lib/locales";
import { allow, forgive } from "@/lib/rate-limit";
import { getFlags } from "@/lib/site";
import { decideQuote } from "@/lib/quotes";

export type ConciergeReply = Reply;
type LeadResult = { ok: true; ref: string; token: string } | { ok: false; errors: Record<string, string> };

export async function submitLead(input: LeadDraft, source: string): Promise<LeadResult> {
  const p = leadSchema.safeParse(input);
  if (!p.success) {
    const known = ["name", "email", "phone", "reach", "dates", "consent"];
    const errors: Record<string, string> = {};
    for (const i of p.error.issues) errors[i.path.join(".") || "form"] ??= known.includes(i.message) ? i.message : "check";
    if (!Object.keys(errors).some((k) => ["contact.name", "contact.phone", "contact.email", "contact.company", "consent", "startDate", "endDate", "travellers"].includes(k))) errors.form = "check";
    return { ok: false, errors };
  }
  if (p.data.website) return { ok: false, errors: { form: "check" } };
  if (p.data.kind === "corporate" && !p.data.contact.company) return { ok: false, errors: { "contact.company": "company" } };
  if (!(await allow("lead", 8, 3600))) return { ok: false, errors: { form: "rate" } };
  const account = await getAccount();
  const lead = await createLead(p.data, { accountId: account?.id, source: /^[\w-]{1,30}$/.test(source) ? source : "direct" });
  return { ok: true, ref: lead.ref, token: lead.token };
}

const turns = z.array(z.object({ role: z.enum(["user", "assistant"]), text: z.string().min(1).max(4000) })).min(1).max(30);
export async function askConcierge(locale: string, messages: { role: "user" | "assistant"; text: string }[]): Promise<ConciergeReply> {
  const l = isLocale(locale) ? locale : "en";
  const m = turns.parse(messages.slice(-20));
  if (!(await getFlags()).concierge) throw new Error("off");
  if (!(await allow("concierge", 40, 3600))) return { text: l === "ar" ? "وصلت إلى حد الرسائل لهذه الساعة. يمكنك إرسال طلبك إلى مستشار مباشرة." : "You have reached this hour's message limit. You can still send your request to a consultant.", cards: [], destinations: [], journey: "", quote: true };
  return converse(l, m);
}
export async function subscribe(locale: string, email: string) {
  const p = z.email().max(160).safeParse(email.trim().toLowerCase());
  if (!p.success || !(await allow("news", 5, 3600))) return { ok: false };
  await (await getDb()).insert(subscribers).values({ email: p.data, locale: isLocale(locale) ? locale : "en" }).onConflictDoNothing();
  return { ok: true };
}
const favs = z.array(z.string().regex(/^(journey|destination):[a-z0-9-]{1,80}$/)).max(200);
export async function syncFavorites(list: string[]) {
  const a = await getAccount();
  const p = favs.safeParse(list);
  if (a && p.success) await (await getDb()).update(accounts).set({ favorites: p.data }).where(eq(accounts.id, a.id));
}

export type AuthState = { error?: string } | null;
export async function accountAuth(_: AuthState, f: FormData): Promise<AuthState> {
  const mode = f.get("mode") === "signup" ? "signup" : "login";
  if (!(await getFlags()).accounts) return { error: "server" };
  const email = z.email().max(160).safeParse(String(f.get("email") ?? "").trim().toLowerCase());
  const password = String(f.get("password") ?? "");
  if (!email.success) return { error: "email" };
  if (!(await allow("acct", 10, 900)) || !(await allow("acct-mail", 10, 900, email.data))) return { error: "rate" };
  const db = await getDb();
  const [found] = await db.select().from(accounts).where(eq(accounts.email, email.data));
  let id = found?.id;
  if (mode === "signup") {
    const name = String(f.get("name") ?? "").trim().slice(0, 120);
    if (name.length < 2) return { error: "name" };
    if (password.length < 10 || password.length > 200) return { error: "password" };
    if (found) return { error: "exists" };
    [{ id }] = await db.insert(accounts).values({ email: email.data, name, passwordHash: await hashPassword(password) }).returning({ id: accounts.id });
  } else {
    // Hash even for unknown e-mails so response time does not reveal who has an account.
    const ok = found ? await verifyPassword(password, found.passwordHash) : (await hashPassword(password), false);
    if (!ok) return { error: "login" };
  }
  await forgive("acct-mail", email.data);
  await startSession("account", id!);
  revalidatePath("/", "layout");
  return null;
}
export async function accountLogout() {
  await endSession("account");
  revalidatePath("/", "layout");
}
export async function accountDelete() {
  const a = await getAccount();
  if (!a) return;
  await endSession("account");
  await (await getDb()).delete(accounts).where(eq(accounts.id, a.id));
  revalidatePath("/", "layout");
}
export async function quoteDecision(token: string, decision: "approved" | "declined") {
  if (!(await allow("quote", 20, 3600))) return { ok: false };
  const ok = await decideQuote(z.string().max(80).parse(token), z.enum(["approved", "declined"]).parse(decision));
  revalidatePath("/", "layout");
  return { ok };
}
