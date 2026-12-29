import type { Metadata } from "next";
import { Suspense } from "react";
import { Compare, type CompareRow } from "@/components/site/compare";
import { Crumbs, PlainHead } from "@/components/site/page-parts";
import { getJourneys } from "@/lib/cards";
import { getT, localeOf } from "@/lib/i18n";
import { pick } from "@/lib/locales";
import { meta } from "@/lib/seo";
import { listContent } from "@/lib/site";
type P = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { const l = await localeOf(params), t = await getT(l); return meta(l, "/compare", t("compare.title"), t("compare.text")); }
export default async function Page({ params }: P) {
  const l = await localeOf(params);
  const [t, cards, items] = await Promise.all([getT(l), getJourneys(l), listContent("journey")]);
  const join = (x: { en: string; ar: string }[]) => x.map((i) => pick(i, l)).join(l === "ar" ? "، " : ", ");
  const all: CompareRow[] = cards.map((c) => { const j = items.find((x) => x.slug === c.slug)!; return { ...c, rows: { hotels: pick(j.hotels, l), rooms: pick(j.rooms, l), meals: pick(j.meals, l), flights: pick(j.flights, l), tours: pick(j.tours, l), transfers: pick(j.transfers, l), cancellation: pick(j.cancellation, l), included: join(j.included), excluded: join(j.excluded), options: join(j.options) } }; });
  return (<><PlainHead title={t("compare.title")} text={t("compare.text")} crumbs={<Crumbs l={l} items={[{ label: t("compare.title") }]} />} /><div className="wrap pb-28"><Suspense><Compare all={all} /></Suspense></div></>);
}
