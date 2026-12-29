import type { Metadata } from "next";
import { Favorites } from "@/components/site/favorites";
import { Crumbs, PlainHead } from "@/components/site/page-parts";
import { getAccount } from "@/lib/auth";
import { getJourneys, getPlaces } from "@/lib/cards";
import { getT, localeOf } from "@/lib/i18n";
import { meta } from "@/lib/seo";
type P = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { const l = await localeOf(params), t = await getT(l); return meta(l, "/favorites", t("shelf.title"), t("fav.text"), { index: false }); }
export default async function Page({ params }: P) {
  const l = await localeOf(params);
  const [t, j, p, a] = await Promise.all([getT(l), getJourneys(l), getPlaces(l), getAccount()]);
  return (<><PlainHead title={t("shelf.title")} text={t("fav.text")} crumbs={<Crumbs l={l} items={[{ label: t("shelf.title") }]} />} /><div className="wrap min-h-[40svh] pb-28"><Favorites journeys={j} places={p} signedIn={!!a} /></div></>);
}
