import type { Tag } from "./tags";
type Tagged = { slug: string; tags: string[]; sort?: number };
/** Shared, explainable ranking: matching tags first, then editorial order. Zero matches are left out. */
export function rank<T extends Tagged>(items: T[], wanted: Partial<Record<Tag, number>>, limit = 3): T[] {
  return items
    .map((i) => ({ i, s: i.tags.reduce((n, t) => n + (wanted[t as Tag] ?? 0), 0) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || (a.i.sort ?? 0) - (b.i.sort ?? 0))
    .slice(0, limit)
    .map((x) => x.i);
}
export const merge = (list: Partial<Record<Tag, number>>[]) => {
  const out: Partial<Record<Tag, number>> = {};
  for (const w of list) for (const [k, v] of Object.entries(w)) out[k as Tag] = (out[k as Tag] ?? 0) + (v ?? 0);
  return out;
};
