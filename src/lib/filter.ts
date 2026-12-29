import type { JourneyCard } from "./cards";
/** Ignores case, accents and the usual Arabic spelling variants, so "الاقصر" finds "الأقصر". */
export const fold = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f\u064b-\u065f\u0670\u0640]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه");
export function filterJourneys(list: JourneyCard[], f: { q?: string; to?: string; tag?: string; nights?: string; sort?: string }) {
  const words = fold(f.q ?? "").split(/\s+/).filter(Boolean);
  const [lo, hi] = /^\d+-\d+$/.test(f.nights ?? "") ? f.nights!.split("-").map(Number) : [0, Infinity];
  const out = list.filter((j) => {
    const hay = fold([j.title, j.summary, ...j.places].join(" "));
    return words.every((w) => hay.includes(w)) && (!f.to || j.dest.includes(f.to)) && (!f.tag || j.tags.includes(f.tag)) && j.nights >= lo && j.nights <= hi;
  });
  if (f.sort === "short") out.sort((a, b) => a.nights - b.nights);
  if (f.sort === "long") out.sort((a, b) => b.nights - a.nights);
  return out;
}
