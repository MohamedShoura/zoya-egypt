import type { Metadata } from "next";
import { Suspense } from "react";
import { JourneysBrowser } from "@/components/site/journeys-browser";
import { ClosingBand, Crumbs, PlainHead } from "@/components/site/page-parts";
import { getJourneys, getPlaces } from "@/lib/cards";
import { getT, localeOf } from "@/lib/i18n";
import { meta } from "@/lib/seo";
import { TAGS, type Tag } from "@/lib/tags";
type P = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { const l = await localeOf(params), t = await getT(l); return meta(l, "/journeys", t("j.title"), t("j.text")); }
export default async function Page({ params }: P) {
  const l = await localeOf(params);
  const [t, journeys, places] = await Promise.all([getT(l), getJourneys(l), getPlaces(l)]);
  const used = new Set(journeys.flatMap((j) => j.tags));
  return (<><PlainHead title={t("j.title")} text={t("j.text")} crumbs={<Crumbs l={l} items={[{ label: t("nav.journeys") }]} />} /><div className="wrap pb-24"><Suspense><JourneysBrowser journeys={journeys} places={places} tags={(Object.keys(TAGS) as Tag[]).filter((k) => used.has(k)).map((k) => ({ value: k, label: TAGS[k][l] }))} /></Suspense></div><ClosingBand l={l} title={t("j.closing")} text={t("j.closingText")} /></>);
}
