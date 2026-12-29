import { EGYPT } from "@/generated/geo";
import { getPlaces } from "@/lib/cards";
import { getT } from "@/lib/i18n";
import type { Locale } from "@/lib/locales";
const eg = EGYPT as unknown as { w: number; h: number; land: string; near: string; nile: string; lake: string; points: Record<string, [number, number]> };
/** Order of stops inside Egypt. Journeys abroad use the world map in the menu, so nothing is drawn for them. */
export async function RouteMap({ l, slugs }: { l: Locale; slugs: string[] }) {
  const stops = slugs.filter((s) => eg.points[s]);
  if (!stops.length) return null;
  const [t, places] = await Promise.all([getT(l), getPlaces(l)]);
  const pts = stops.map((s) => eg.points[s]);
  return (
    <section className="mt-16"><h2 className="d3 mb-5">{t("p.map")}</h2>
      <div className="grid items-center gap-8 bg-mint p-5 sm:grid-cols-[1.3fr_1fr] sm:p-8">
        <svg viewBox={`0 0 ${eg.w} ${eg.h}`} className="h-auto max-h-[30rem] w-full" aria-hidden="true"><path d={eg.land} fill="#fff" stroke="#167052" /><path d={eg.lake} fill="#163f70" /><path d={eg.nile} fill="none" stroke="#163f70" strokeWidth="2.5" />{pts.length > 1 && <polyline points={pts.map((p) => p.join(",")).join(" ")} fill="none" stroke="#0e9868" strokeWidth="4" strokeDasharray="2 11" strokeLinecap="round" />}{pts.map(([x, y], i) => <g key={i}><circle cx={x} cy={y} r="19" fill="#167052" stroke="#fff" strokeWidth="3" /><text x={x} y={y + 7} textAnchor="middle" fontSize="20" fontWeight="700" fill="#fff">{i + 1}</text></g>)}</svg>
        <ol className="list-inside list-decimal space-y-2 text-lg font-medium">{stops.map((s) => <li key={s}>{places.find((p) => p.slug === s)?.name}</li>)}</ol>
      </div></section>
  );
}
