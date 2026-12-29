import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ClosingBand, Crumbs, PlainHead } from "@/components/site/page-parts";
import { altFor } from "@/lib/cards";
import { getT, localeOf } from "@/lib/i18n";
import { pick } from "@/lib/locales";
import { meta } from "@/lib/seo";
import { listContent } from "@/lib/site";
type P = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { const l = await localeOf(params), t = await getT(l); return meta(l, "/experiences", t("exp.title"), t("exp.text")); }
export default async function Page({ params }: P) {
  const l = await localeOf(params);
  const [t, items] = await Promise.all([getT(l), listContent("experience")]);
  const alts = await Promise.all(items.map((e) => altFor(e.image, l, pick(e.name, l))));
  return (<><PlainHead title={t("exp.title")} text={t("exp.text")} crumbs={<Crumbs l={l} items={[{ label: t("menu.styles") }]} />} />
    <div className="wrap grid gap-x-10 gap-y-16 pb-28 sm:grid-cols-2 lg:grid-cols-3">{items.map((e, i) => <Link key={e.slug} href={`/${l}/experiences/${e.slug}`} className="zoom group block"><div className="arch shot aspect-[4/5]"><Image src={e.image} alt={alts[i]} fill sizes="(max-width: 640px) 100vw, 26rem" quality={60} preload={i < 2} /></div><h2 className="d3 mt-6 group-hover:text-green">{pick(e.name, l)}</h2><p className="mt-1 text-soft">{pick(e.summary, l)}</p></Link>)}</div>
    <ClosingBand l={l} title={t("dest.closing")} text={t("dest.closingText")} /></>);
}
