import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Crumbs, PlainHead } from "@/components/site/page-parts";
import { WhatsApp } from "@/components/site/whatsapp";
import { altFor } from "@/lib/cards";
import { getT, localeOf } from "@/lib/i18n";
import { fmtDate, fmtMoney, pick } from "@/lib/locales";
import { meta } from "@/lib/seo";
import { listContent } from "@/lib/site";
type P = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { const l = await localeOf(params), t = await getT(l); return meta(l, "/offers", t("nav.offers"), t("of.text"), { index: (await listContent("offer")).length > 0 }); }
export default async function Page({ params }: P) {
  const l = await localeOf(params);
  const [t, items] = await Promise.all([getT(l), listContent("offer")]);
  const alts = await Promise.all(items.map((o) => altFor(o.image, l, pick(o.title, l))));
  return (<><PlainHead title={t("nav.offers")} text={items.length ? t("of.text") : t("of.none")} crumbs={<Crumbs l={l} items={[{ label: t("nav.offers") }]} />}>{!items.length && <div className="mt-8 flex flex-wrap gap-3"><Link href={`/${l}/journeys`} className="btn btn-primary">{t("compare.browse")}</Link><WhatsApp /></div>}</PlainHead>
    <div className="wrap space-y-16 pb-28">{items.map((o, i) => <article key={o.slug} className="grid gap-8 border-t border-line pt-10 lg:grid-cols-2"><div className="shot aspect-[3/2]"><Image src={o.image} alt={alts[i]} fill sizes="(max-width: 1024px) 100vw, 42rem" quality={60} /></div><div><h2 className="d2">{pick(o.title, l)}</h2><p className="lead mt-3">{pick(o.text, l)}</p>{o.price && <p className="d3 mt-5">{t("price.person", { x: fmtMoney(o.price, o.currency, l) })}</p>}<p className="mt-3 font-semibold">{t("of.until", { x: fmtDate(o.validUntil, l) })}</p><p className="mt-3 text-soft">{pick(o.conditions, l)}</p><div className="mt-6 flex flex-wrap gap-3">{o.journey && <Link href={`/${l}/journeys/${o.journey}`} className="btn btn-primary">{t("of.view")}</Link>}<WhatsApp lines={[{ label: t("nav.offers"), value: pick(o.title, l) }]} /></div></div></article>)}</div></>);
}
