import type { Metadata } from "next";
import { Crumbs } from "@/components/site/page-parts";
import { TripBuilder } from "@/components/site/trip-builder";
import { getPlaces } from "@/lib/cards";
import { getT, localeOf } from "@/lib/i18n";
import { firstNumber } from "@/lib/itinerary";
import { pick } from "@/lib/locales";
import { meta } from "@/lib/seo";
import { listContent } from "@/lib/site";
import { TAGS, type Tag } from "@/lib/tags";
type P = { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };
export async function generateMetadata({ params }: P): Promise<Metadata> { const l = await localeOf(params), t = await getT(l); return meta(l, "/plan", t("b.title"), t("b.text")); }
export default async function Page({ params, searchParams }: P) {
  const l = await localeOf(params), q = await searchParams;
  const [t, places, items] = await Promise.all([getT(l), getPlaces(l), listContent("destination")]);
  const s = (k: string) => (typeof q[k] === "string" ? (q[k] as string).slice(0, 80) : "");
  const n = (k: string, max: number) => Math.min(max, Math.max(0, Math.trunc(Number(s(k))) || 0));
  const day = (k: string) => (/^\d{4}-\d{2}-\d{2}$/.test(s(k)) ? s(k) : "");
  const to = s("to").split(/[.,]/).filter((x) => places.some((p) => p.slug === x));
  const initial: Record<string, unknown> = {};
  if (to.length) initial.to = to;
  if (s("from")) initial.from = s("from");
  if (day("start")) initial.start = day("start");
  if (day("end")) initial.end = day("end");
  if (n("nights", 60)) initial.nights = n("nights", 60);
  if (n("adults", 500)) initial.adults = n("adults", 500);
  if (n("children", 12)) { initial.children = n("children", 12); initial.ages = s("ages").split("-").filter((a) => /^\d{1,2}$/.test(a)); }
  if (n("rooms", 100)) initial.rooms = n("rooms", 100);
  if (["value", "comfort", "premium"].includes(s("budget"))) initial.budget = s("budget");
  if (s("like") in TAGS) initial.likes = [s("like")];
  if (s("service") === "flights") initial.extras = ["flights"];
  if (s("service") === "transport") initial.extras = ["driver"];
  const who = ({ solo: { adults: 1 }, couple: { adults: 2 }, family: { adults: 2, children: 2 }, friends: { adults: 4 }, team: { adults: 10 } } as Record<string, object>)[s("who")];
  if (who) Object.assign(initial, who);
  return (
    <div data-builder className="wrap pb-28 pt-8 sm:pt-12">
      <Crumbs l={l} items={[{ label: t("cta.plan") }]} /><h1 className="d3 mb-8 mt-3">{t("b.title")}</h1>
      <TripBuilder key={JSON.stringify(initial)} initial={initial} tags={(Object.keys(TAGS) as Tag[]).map((k) => ({ value: k, label: TAGS[k][l] }))} places={places.map((p) => { const d = items.find((x) => x.slug === p.slug)!; return { ...p, highlights: d.highlights.map((h) => pick(h, l)), minNights: firstNumber(d.idealStay.en) }; })} />
    </div>
  );
}
