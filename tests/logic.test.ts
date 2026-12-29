import { describe, expect, it } from "vitest";
import { destinations } from "@/content/seed/destinations";
import { journeys } from "@/content/seed/journeys";
import { experiences, faqs, services, stories } from "@/content/seed/rest";
import { UI } from "@/dict/ui";
import { guided, brief, type Knowledge } from "@/lib/concierge";
import { SCHEMAS } from "@/lib/content-types";
import { hashPassword, verifyPassword } from "@/lib/crypto";
import { filterJourneys, fold } from "@/lib/filter";
import { nightsBetween, outline } from "@/lib/itinerary";
import { leadSchema } from "@/lib/lead-schema";
import { metrics, type LeadRow } from "@/lib/metrics";
import { can } from "@/lib/permissions";
import { isExpired, mergeLines, publicLines, totals } from "@/lib/quote";
import { rank } from "@/lib/recommend";

const line = { description: "Nights", qty: 3, cost: 800, price: 1000 };
const flat = (x: { slug: string; sort: number; data: object }) => ({ id: x.slug, slug: x.slug, sort: x.sort, status: "published", verification: "", updatedAt: new Date(), ...x.data });

describe("quotations", () => {
  it("adds up price, cost, profit and margin", () => expect(totals([line, { ...line, qty: 1, cost: 0.1, price: 0.2 }])).toEqual({ price: 3000.2, cost: 2400.1, profit: 600.1, margin: 20 }));
  it("has a zero margin when nothing is priced", () => expect(totals([]).margin).toBe(0));
  it("never lets cost through to the customer view", () => expect(JSON.stringify(publicLines([line]))).not.toMatch(/cost|800/));
  it("keeps the stored cost when a role that cannot see it saves, even after reordering", () => {
    const saved = [line, { ...line, description: "Car", cost: 50 }];
    expect(mergeLines([{ ...saved[1], cost: 0, from: 1 }, { ...line, cost: 999, from: null }], saved, false).map((l) => l.cost)).toEqual([50, 0]);
  });
  it("is valid through its last day", () => { expect(isExpired("2027-01-05", "2027-01-05")).toBe(false); expect(isExpired("2027-01-05", "2027-01-06")).toBe(true); });
});
describe("permissions", () => {
  it("shows margins to administrators and managers only", () => expect(["admin", "manager", "sales", "editor", "operations"].filter((r) => can(r, "margins:read"))).toEqual(["admin", "manager"]));
  it("keeps customer data away from editors", () => expect(can("editor", "leads:read")).toBe(false));
  it("gives an unknown role nothing", () => expect(can("intruder", "content:read")).toBe(false));
});
describe("enquiry validation", () => {
  const ok = { kind: "trip", locale: "en", consent: true, contact: { name: "Nadia", phone: "+20 100 000 0000" } };
  it("accepts a name and one way to reply", () => expect(leadSchema.safeParse(ok).success).toBe(true));
  it("needs consent", () => expect(leadSchema.safeParse({ ...ok, consent: false }).success).toBe(false));
  it("needs a phone or an email", () => expect(leadSchema.safeParse({ ...ok, contact: { name: "Nadia" } }).success).toBe(false));
  it("refuses a return before departure", () => expect(leadSchema.safeParse({ ...ok, startDate: "2027-03-10", endDate: "2027-03-01" }).success).toBe(false));
  it("refuses nested or oversized extras", () => { expect(leadSchema.safeParse({ ...ok, details: { a: { b: 1 } } }).success).toBe(false); expect(leadSchema.safeParse({ ...ok, details: { a: "x".repeat(3000) } }).success).toBe(false); });
});
describe("itinerary", () => {
  const s = (slug: string, minNights: number) => ({ slug, name: slug, highlights: ["a", "b", "c"], minNights });
  it("spends exactly the nights available", () => { for (const n of [1, 2, 5, 9, 21]) expect(outline([s("a", 3), s("b", 2), s("c", 4)], n).reduce((x, y) => x + y.nights, 0)).toBe(n); });
  it("leaves out places that do not fit", () => expect(outline([s("a", 1), s("b", 1), s("c", 1)], 2)).toHaveLength(2));
  it("ignores impossible dates", () => expect(nightsBetween("2027-01-05", "2027-01-02")).toBeNull());
});
describe("search and recommendations", () => {
  it("folds Arabic spelling variants", () => expect(fold("الأقصر")).toBe(fold("الاقصر")));
  it("filters by place and length together", () => {
    const j = (title: string, dest: string[], nights: number) => ({ title, summary: "", places: dest, dest, tags: [], nights }) as never;
    expect(filterJourneys([j("A", ["cairo"], 3), j("B", ["cairo"], 9), j("C", ["dahab"], 3)], { to: "cairo", nights: "1-4" })).toHaveLength(1);
  });
  it("recommends nothing rather than something irrelevant", () => expect(rank([{ slug: "x", tags: ["beach"] }], { culture: 2 })).toEqual([]));
});
describe("dashboard numbers", () => {
  const l = (id: string, stage: string): LeadRow => ({ id, stage, source: "google", kind: "trip", destinations: ["cairo"], journeySlug: null, assignedTo: null, lostReason: stage === "lost" ? "Price" : null, createdAt: new Date() });
  const m = metrics([l("1", "won"), l("2", "new"), l("3", "lost"), l("4", "qualified")], [{ leadId: "1", status: "confirmed", currency: "EGP", total: 100, journeySlug: null }, { leadId: "1", status: "confirmed", currency: "USD", total: 50, journeySlug: null }, { leadId: "2", status: "requested", currency: "EGP", total: 900, journeySlug: null }]);
  it("counts only confirmed money and never mixes currencies", () => expect(m.revenue).toEqual([{ currency: "EGP", sum: 100, average: 100 }, { currency: "USD", sum: 50, average: 50 }]));
  it("derives conversion from leads with a confirmed booking", () => expect(m).toMatchObject({ conversion: 25, qualified: 2, lost: 1, requests: 3, confirmed: 2 }));
  it("shows no rate without leads", () => expect(metrics([], []).conversion).toBeNull());
});
describe("guided concierge", () => {
  const k = { destinations: destinations.map(flat), journeys: journeys.map(flat), services: services.map(flat), faqs: faqs.map(flat) } as unknown as Knowledge;
  const ask = (text: string, l: "en" | "ar" = "en") => guided(l, [{ role: "user", text }], k);
  it("answers price questions without a number", () => { for (const r of [ask("How much is a Nile trip?"), ask("بكام رحلة النيل؟", "ar")]) expect(r.text).not.toMatch(/\d/); });
  it("suggests published journeys for a place", () => { const r = ask("I want to see Siwa"); expect(r.destinations).toContain("siwa"); expect(r.cards.length).toBeGreaterThan(0); });
  it("hands over when asked for a person", () => expect(ask("Can a consultant call me?").quote).toBe(true));
  it("steps back from medical questions", () => expect(ask("Is it safe while pregnant?").cards).toEqual([]));
  it("gives the AI no unverified price", () => expect(brief(k)).not.toMatch(/priceFrom/));
});
describe("content", () => {
  const sets = { destination: destinations, journey: journeys, experience: experiences, service: services, story: stories, faq: faqs };
  it("matches its schema", () => { for (const [t, list] of Object.entries(sets)) for (const i of list) expect(SCHEMAS[t as keyof typeof sets].safeParse(i.data).success, `${t}/${i.slug}`).toBe(true); });
  it("has Arabic for every English text", () => { const walk = (o: unknown, at: string) => { if (o && typeof o === "object") { const x = o as Record<string, unknown>; if (typeof x.en === "string") expect(!x.en || /[\u0600-\u06ff]/.test(String(x.ar)), `${at}: ${x.en}`).toBe(true); else for (const [k, v] of Object.entries(x)) walk(v, `${at}.${k}`); } }; for (const [t, list] of Object.entries(sets)) for (const i of list) walk(i.data, `${t}/${i.slug}`); });
  it("publishes no price nobody confirmed", () => expect(journeys.filter((j) => j.data.priceVerified)).toEqual([]));
  it("keeps the same placeholders in both languages", () => { const h = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(); for (const [k, v] of Object.entries(UI)) expect(h(v.ar), k).toBe(h(v.en)); });
});
it("stores passwords as salted hashes", async () => { const a = await hashPassword("correct horse battery"), b = await hashPassword("correct horse battery"); expect(a).not.toBe(b); expect(await verifyPassword("correct horse battery", a)).toBe(true); expect(await verifyPassword("wrong", a)).toBe(false); });
