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
export async function generateMetadata({ params }: P): Promise<Metadata> { const l = await localeOf(params), t = await getT(l); return meta(l, "/services", t("svc.title"), t("svc.text")); }
export default async function Page({ params }: P) {
  const l = await localeOf(params);
  const [t, items] = await Promise.all([getT(l), listContent("service")]);
  const alts = await Promise.all(items.map((e) => altFor(e.image, l, pick(e.name, l))));
  return (<><PlainHead title={t("svc.title")} text={t("svc.text")} crumbs={<Crumbs l={l} items={[{ label: t("nav.services") }]} />} />
    <div className="wrap pb-24">{items.map((s, i) => <Link key={s.slug} href={`/${l}/services/${s.slug}`} className="zoom group grid items-center gap-x-12 gap-y-4 border-t border-line py-8 last:border-b sm:grid-cols-[14rem_1fr] lg:grid-cols-[20rem_1fr_1.1fr]"><div className="shot aspect-[16/10]"><Image src={s.image} alt={alts[i]} fill sizes="20rem" quality={60} /></div><h2 className="d3 group-hover:text-green">{pick(s.name, l)}</h2><p className="text-soft sm:col-start-2 lg:col-start-3">{pick(s.summary, l)}</p></Link>)}</div>
    <ClosingBand l={l} title={t("dest.closing")} text={t("dest.closingText")} /></>);
}
