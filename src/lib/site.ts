import "server-only";
import { and, asc, eq, inArray } from "drizzle-orm";
import { cache } from "react";
import { getDb } from "@/db";
import { content, flags, settings } from "@/db/schema";
import type { ContentType, Item } from "./content-types";
import { DEFAULT_SETTINGS, type SiteSettings } from "./settings";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");

const row = (r: typeof content.$inferSelect) => ({ id: r.id, slug: r.slug, status: r.status, verification: r.verification, sort: r.sort, updatedAt: r.updatedAt, ...r.data });

export const getFlags = cache(async () => {
  const rows = await (await getDb()).select().from(flags);
  return Object.fromEntries(rows.map((f) => [f.key, f.enabled])) as Record<string, boolean>;
});

/** Published items only. Services also need their activation switch on. */
export const listContent = cache(async <T extends ContentType>(type: T): Promise<Item<T>[]> => {
  const rows = await (await getDb()).select().from(content).where(and(eq(content.type, type), eq(content.status, "published"))).orderBy(asc(content.sort), asc(content.slug));
  let items = rows.map(row) as unknown as Item<T>[];
  if (type === "service") {
    const f = await getFlags();
    items = items.filter((i) => f[(i as unknown as Item<"service">).flag]);
  }
  if (type === "testimonial") items = items.filter((i) => (i as unknown as Item<"testimonial">).permission);
  if (type === "offer") {
    const today = new Date().toISOString().slice(0, 10);
    items = items.filter((i) => (i as unknown as Item<"offer">).validUntil >= today);
  }
  return items;
});
export async function getItem<T extends ContentType>(type: T, slug: string): Promise<Item<T> | null> {
  return (await listContent(type)).find((i) => i.slug === slug) ?? null;
}
export const getSettings = cache(async (): Promise<SiteSettings> => {
  const rows = await (await getDb()).select().from(settings).where(inArray(settings.key, Object.keys(DEFAULT_SETTINGS)));
  const out = structuredClone(DEFAULT_SETTINGS) as Record<string, object>;
  for (const r of rows) out[r.key] = { ...out[r.key], ...r.value };
  return out as SiteSettings;
});
/** A price is public only when somebody confirmed it. */
export const publicPrice = (j: { priceFrom: number | null; priceVerified: boolean }) => (j.priceVerified && j.priceFrom ? j.priceFrom : null);
