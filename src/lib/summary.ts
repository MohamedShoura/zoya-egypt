import "server-only";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { customers, leads } from "@/db/schema";
import type { Key } from "@/dict/ui";
import { getT } from "./i18n";
import { firstNumber, nightsBetween, outline } from "./itinerary";
import { fmtDate, pick, type Locale } from "./locales";
import { listContent } from "./site";
import { TAGS, type Tag } from "./tags";
import { UI } from "@/dict/ui";

/** Everything shown on the traveller's private summary page and in its PDF. Reached only by an unguessable token. */
export async function requestSummary(token: string, l: Locale) {
  if (!/^[\w-]{20,60}$/.test(token)) return null;
  const [r] = await (await getDb()).select({ lead: leads, name: customers.name }).from(leads).innerJoin(customers, eq(customers.id, leads.customerId)).where(eq(leads.token, token));
  if (!r) return null;
  const [t, places, journeys, services] = await Promise.all([getT(l), listContent("destination"), listContent("journey"), listContent("service")]);
  const { lead } = r, d = lead.details as Record<string, unknown>, sep = l === "ar" ? "، " : ", ";
  const str = (k: string) => (typeof d[k] === "string" ? (d[k] as string) : ""), num = (k: string) => (typeof d[k] === "number" ? (d[k] as number) : 0), arr = (k: string) => (Array.isArray(d[k]) ? (d[k] as string[]) : []);
  const tr = (g: string, v: string) => (v && `${g}.${v}` in UI ? t(`${g}.${v}` as Key) : v);
  const nights = nightsBetween(lead.startDate ?? "", lead.endDate ?? "") ?? (num("nights") || null);
  const chosen = lead.destinations.flatMap((s) => places.find((p) => p.slug === s) ?? []);
  const plan = lead.kind === "trip" ? outline(chosen.map((p) => ({ slug: p.slug, name: pick(p.name, l), highlights: p.highlights.map((h) => pick(h, l)), minNights: firstNumber(p.idealStay.en) })), nights) : [];
  const journey = journeys.find((j) => j.slug === lead.journeySlug), service = services.find((s) => s.slug === str("service"));
  const rows: [string, string][] = [
    [t("p.journey"), journey ? pick(journey.title, l) : ""], [t("wa.service"), service ? pick(service.name, l) : ""], [t("co.event"), tr("co.e", str("eventType"))], [t("b.from"), str("from")],
    [t("search.to"), str("destination") || (lead.kind !== "trip" ? chosen.map((p) => pick(p.name, l)).join(sep) : "")],
    [t("b.when"), lead.startDate ? `${fmtDate(lead.startDate, l)}${lead.endDate ? ` ${t("to")} ${fmtDate(lead.endDate, l)}` : ""}${d.flexible ? ` (${t("b.flexible")})` : ""}` : nights ? t("b.nightsOpen", { n: nights }) : ""],
    [t("b.who"), num("adults") ? `${t("b.adultsN", { n: num("adults") })}${num("children") ? `${sep}${t("b.childrenN", { n: num("children") })}${arr("ages").length ? ` (${arr("ages").join(sep)})` : ""}` : ""}` : lead.travellers ? String(lead.travellers) : ""],
    [t("b.budget"), tr("budget", lead.budget ?? "")], [t("b.stay"), [tr("hotel", str("hotel")), num("rooms") ? t("b.roomsN", { n: num("rooms") }) : "", tr("meals", str("meals"))].filter(Boolean).join(sep) || str("accommodation")],
    [t("b.likes"), arr("likes").map((x) => TAGS[x as Tag]?.[l] ?? x).join(sep)], [t("b.extras"), [...arr("extras").map((x) => tr("extra", x)), ...arr("services").map((x) => tr("co.s", x))].join(sep)],
    [t("form.callDate"), str("callDate") ? fmtDate(str("callDate"), l) : ""], [t("b.notes"), str("message")],
  ];
  return { ref: lead.ref, kind: lead.kind, name: str("contactName") || r.name, createdAt: lead.createdAt, plan, rows: rows.filter((x) => x[1]), image: chosen[0]?.image ?? journey?.image ?? "/media/giza.jpg", title: plan.length ? plan.map((p) => p.name).join(sep) : journey ? pick(journey.title, l) : t("plan.request") };
}
export type Summary = NonNullable<Awaited<ReturnType<typeof requestSummary>>>;
