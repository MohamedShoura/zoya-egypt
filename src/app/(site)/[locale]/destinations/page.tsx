import type { Metadata } from "next";
import { EgyptMap, WorldMap } from "@/components/site/maps";
import { ClosingBand, Crumbs, PlainHead } from "@/components/site/page-parts";
import { getJourneys, getPlaces } from "@/lib/cards";
import { getT, localeOf } from "@/lib/i18n";
import { meta } from "@/lib/seo";
type P = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { const l = await localeOf(params), t = await getT(l); return meta(l, "/destinations", t("dest.title"), t("dest.text")); }
export default async function Page({ params }: P) {
  const l = await localeOf(params);
  const [t, places, journeys] = await Promise.all([getT(l), getPlaces(l), getJourneys(l)]);
  const counts = Object.fromEntries(places.map((p) => [p.slug, journeys.filter((j) => j.dest.includes(p.slug)).length]));
  return (<><PlainHead title={t("dest.title")} text={t("dest.text")} crumbs={<Crumbs l={l} items={[{ label: t("dest.title") }]} />} />
    <section className="wrap pb-24"><h2 className="sr-only">{t("nav.egypt")}</h2><EgyptMap places={places.filter((p) => p.region === "egypt")} counts={counts} /></section>
    <section className="on-dark band bg-night text-white"><div className="wrap"><h2 className="d2 mb-10">{t("home.world")}</h2><WorldMap places={places.filter((p) => p.region === "world")} /></div></section>
    <ClosingBand l={l} title={t("dest.closing")} text={t("dest.closingText")} /></>);
}
