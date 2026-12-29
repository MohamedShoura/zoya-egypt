/* Database tasks: tsx scripts/db.ts migrate seed admin demo demo-clear */
import { existsSync, readFileSync } from "node:fs";
import { eq, inArray } from "drizzle-orm";
if (existsSync(".env.local")) process.loadEnvFile(".env.local");
if (existsSync(".env")) process.loadEnvFile(".env");
import { getDb, usingEmbedded } from "../src/db";
import { activities, bookings, content, customers, events, flags, leads, media, quotations, users } from "../src/db/schema";
import { destinations } from "../src/content/seed/destinations";
import { journeys } from "../src/content/seed/journeys";
import { experiences, faqs, flagSeed, services, stories } from "../src/content/seed/rest";
import { SCHEMAS, type ContentType } from "../src/lib/content-types";
import { hashPassword, newToken, shortRef } from "../src/lib/crypto";

const db = await getDb();

const tasks: Record<string, () => Promise<void>> = {
  async migrate() {
    const { migrate } = usingEmbedded() ? await import("drizzle-orm/pglite/migrator") : await import("drizzle-orm/node-postgres/migrator");
    await (migrate as (d: unknown, c: { migrationsFolder: string }) => Promise<void>)(db, { migrationsFolder: "drizzle" });
    console.log("Migrations applied", usingEmbedded() ? "(embedded database)" : "(DATABASE_URL)");
  },
  /** Safe to re-run: existing rows are never overwritten, so edits made in the control center survive. */
  async seed() {
    const sets: Record<string, { slug: string; sort: number; status?: string; verification: string; data: unknown }[]> = { destination: destinations, journey: journeys, experience: experiences, service: services, story: stories, faq: faqs };
    let n = 0;
    for (const [type, items] of Object.entries(sets)) {
      for (const i of items) {
        const data = SCHEMAS[type as ContentType].parse(i.data);
        const r = await db.insert(content).values({ type, slug: i.slug, sort: i.sort, status: i.status ?? "published", verification: i.verification, data }).onConflictDoNothing().returning({ id: content.id });
        n += r.length;
      }
    }
    for (const [key, label, enabled, evidence, note] of flagSeed) await db.insert(flags).values({ key, label, enabled, evidence, note }).onConflictDoNothing();
    for (const m of JSON.parse(readFileSync("src/content/media.json", "utf8"))) await db.insert(media).values({ path: m.path, alt: m.alt, credit: m.credit, license: m.license, width: m.width, height: m.height }).onConflictDoNothing();
    console.log(`Content seeded: ${n} new items`);
  },
  /** Snapshot for a hosted preview. Holds the published content and no staff account, so the control center stays closed. */
  async snapshot() {
    if (!usingEmbedded()) throw new Error("The snapshot is made from the embedded database only");
    const { mkdirSync, writeFileSync } = await import("node:fs");
    const file = await (db as unknown as { $client: { dumpDataDir(c: "gzip"): Promise<Blob> } }).$client.dumpDataDir("gzip");
    mkdirSync(".preview", { recursive: true });
    writeFileSync(".preview/db.tar.gz", Buffer.from(await file.arrayBuffer()));
    console.log(`Preview snapshot written (${Math.round(file.size / 1024)} KB)`);
  },
  async admin() {
    const email = (process.env.ADMIN_EMAIL || "admin@zoya.local").toLowerCase();
    const [found] = await db.select().from(users).where(eq(users.email, email));
    if (found) return console.log(`Administrator ${email} already exists`);
    const given = process.env.ADMIN_PASSWORD;
    if (given && given.length < 12) throw new Error("ADMIN_PASSWORD must have at least 12 characters");
    const password = given || newToken(12);
    await db.insert(users).values({ email, name: "Administrator", role: "admin", passwordHash: await hashPassword(password) });
    console.log(`Administrator created: ${email}`);
    if (!given) console.log(`Password (shown once): ${password}`);
  },
  async demo() {
    if (process.env.NODE_ENV === "production") throw new Error("Demo records are for development only");
    const day = 86400_000, now = Date.now();
    const rows: [string, string, string, string[], string | null, string, number][] = [
      ["DEMO Family A", "trip", "new", ["hurghada"], "red-sea-reset", "google", 1], ["DEMO Couple B", "quote", "contacted", ["maldives"], "maldives-for-two", "instagram", 3], ["DEMO Pharma C", "corporate", "proposal", ["sharm-el-sheikh"], "team-days-by-the-sea", "linkedin", 9],
      ["DEMO School D", "corporate", "qualified", ["alexandria", "giza"], "history-days-for-schools", "direct", 6], ["DEMO Visitor E", "trip", "won", ["cairo", "luxor", "aswan"], "cairo-and-the-nile", "google", 20], ["DEMO Couple F", "quote", "lost", ["maldives"], "maldives-for-two", "facebook", 25], ["DEMO Visitor G", "concierge", "negotiation", ["luxor"], "luxor-eclipse-2027", "direct", 12],
    ];
    for (const [name, kind, stage, dest, journeySlug, source, ago] of rows) {
      const createdAt = new Date(now - ago * day);
      const [c] = await db.insert(customers).values({ name, email: `${name.toLowerCase().replace(/\W+/g, ".")}@example.com`, company: kind === "corporate" ? name : null, isDemo: true, createdAt }).returning();
      const [ld] = await db.insert(leads).values({ ref: shortRef("ZE"), token: newToken(), kind, stage, customerId: c.id, source, destinations: dest, journeySlug, travellers: 2 + ago, budget: "flexible", lostReason: stage === "lost" ? "Price" : null, isDemo: true, createdAt, followUpAt: stage === "contacted" ? new Date(now + day) : null }).returning();
      await db.insert(activities).values({ leadId: ld.id, type: "system", body: "Demo record", createdAt });
      if (["proposal", "negotiation", "won"].includes(stage)) {
        const [q] = await db.insert(quotations).values({ number: shortRef("Q"), token: newToken(), leadId: ld.id, title: "Demo quotation", validUntil: new Date(now + 10 * day).toISOString().slice(0, 10), status: stage === "won" ? "approved" : "sent", lines: [{ description: "Demo hotel nights", qty: 4, cost: 9000, price: 11000 }, { description: "Demo transfers", qty: 2, cost: 1500, price: 2000 }], isDemo: true, createdAt }).returning();
        if (stage === "won") await db.insert(bookings).values({ ref: shortRef("B"), leadId: ld.id, quotationId: q.id, status: "confirmed", paymentStatus: "paid", supplierStatus: "confirmed", total: 48000, startDate: new Date(now + 30 * day).toISOString().slice(0, 10), isDemo: true, createdAt });
      }
    }
    console.log("Demo records added. Remove them with: npm run demo:clear");
  },
  async "demo-clear"() {
    const c = await db.select({ id: customers.id }).from(customers).where(eq(customers.isDemo, true));
    await db.delete(leads).where(eq(leads.isDemo, true));
    if (c.length) await db.delete(customers).where(inArray(customers.id, c.map((x) => x.id)));
    await db.delete(events).where(eq(events.source, "demo"));
    console.log(`Removed ${c.length} demo customers and their records`);
  },
};
for (const t of process.argv.slice(2)) {
  if (!tasks[t]) throw new Error(`Unknown task ${t}`);
  await tasks[t]();
}
process.exit(0);
