import "server-only";
import { cache } from "react";
import { getDb } from "@/db";
import { media } from "@/db/schema";
import type { Item } from "./content-types";
import { pick, type Locale } from "./locales";
import { listContent, publicPrice } from "./site";

export const getMedia = cache(async () => new Map((await (await getDb()).select().from(media)).map((m) => [m.path, m])));

export type PlaceCard = { slug: string; name: string; tagline: string; image: string; alt: string; region: "egypt" | "world"; tags: string[]; stay: string };
export type JourneyCard = { slug: string; title: string; summary: string; image: string; alt: string; days: number; nights: number; dest: string[]; places: string[]; tags: string[]; featured: boolean; sort: number; price: number | null; currency: string; hotels: string };

export const getPlaces = cache(async (l: Locale): Promise<PlaceCard[]> => {
  const [items, m] = await Promise.all([listContent("destination"), getMedia()]);
  return items.map((d) => ({ slug: d.slug, name: pick(d.name, l), tagline: pick(d.tagline, l), image: d.image, alt: pick(m.get(d.image)?.alt, l) || pick(d.name, l), region: d.region, tags: d.tags, stay: pick(d.idealStay, l) }));
});
export const getJourneys = cache(async (l: Locale): Promise<JourneyCard[]> => {
  const [items, places, m] = await Promise.all([listContent("journey"), getPlaces(l), getMedia()]);
  const names = new Map(places.map((p) => [p.slug, p.name]));
  return items.map((j) => toCard(j, l, names, pick(m.get(j.image)?.alt, l)));
});
const toCard = (j: Item<"journey">, l: Locale, names: Map<string, string>, alt: string): JourneyCard => ({
  slug: j.slug, title: pick(j.title, l), summary: pick(j.summary, l), image: j.image, alt: alt || pick(j.title, l), days: j.days, nights: j.nights, dest: j.destinations, places: j.destinations.flatMap((s) => names.get(s) ?? []), tags: j.tags, featured: j.featured, sort: j.sort, price: publicPrice(j), currency: j.currency, hotels: pick(j.hotels, l),
});
export async function altFor(path: string, l: Locale, fallback = "") {
  return pick((await getMedia()).get(path)?.alt, l) || fallback;
}
