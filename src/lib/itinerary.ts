/** Turns the traveller's own choices into a first outline. It never adds places, prices or hotels they did not choose. */
export type Stop = { slug: string; name: string; highlights: string[]; minNights: number };
export type OutlineStop = { slug: string; name: string; nights: number; from: number; ideas: string[] };

export const nightsBetween = (a?: string, b?: string) => {
  if (!a || !b) return null;
  const n = Math.round((Date.parse(b) - Date.parse(a)) / 86400_000);
  return n > 0 ? n : null;
};
/** Share nights by each place's usual stay, at least one night each while nights last. */
export function outline(stops: Stop[], total: number | null): OutlineStop[] {
  if (!stops.length) return [];
  const weights = stops.map((s) => Math.max(1, s.minNights));
  const sum = weights.reduce((a, b) => a + b, 0);
  const n = total ?? sum;
  const used = stops.slice(0, Math.max(1, Math.min(stops.length, n)));
  const w = used.map((_, i) => weights[i]);
  const wsum = w.reduce((a, b) => a + b, 0);
  const nights = w.map(() => 1);
  let left = n - used.length;
  const exact = w.map((x) => (x / wsum) * left);
  exact.forEach((x, i) => (nights[i] += Math.floor(x)));
  left = n - nights.reduce((a, b) => a + b, 0);
  exact.map((x, i) => ({ i, r: x - Math.floor(x) })).sort((a, b) => b.r - a.r || a.i - b.i).slice(0, Math.max(0, left)).forEach(({ i }) => nights[i]++);
  let day = 1;
  return used.map((s, i) => {
    const o = { slug: s.slug, name: s.name, nights: nights[i], from: day, ideas: s.highlights.slice(0, Math.max(2, nights[i])) };
    day += nights[i];
    return o;
  });
}
export const firstNumber = (s: string) => Number(s.match(/\d+/)?.[0] ?? 2);
