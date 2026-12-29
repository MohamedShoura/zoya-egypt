import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ClosingBand, Crumbs, PlainHead } from "@/components/site/page-parts";
import { altFor } from "@/lib/cards";
import { getT, localeOf } from "@/lib/i18n";
import { fmtDate, pick } from "@/lib/locales";
import { meta } from "@/lib/seo";
import { listContent } from "@/lib/site";
type P = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { const l = await localeOf(params), t = await getT(l); return meta(l, "/stories", t("st.title"), t("st.text")); }
export default async function Page({ params }: P) {
  const l = await localeOf(params);
  const [t, items] = await Promise.all([getT(l), listContent("story")]);
  const alts = await Promise.all(items.map((s) => altFor(s.image, l, "")));
  return (<><PlainHead title={t("st.title")} text={t("st.text")} crumbs={<Crumbs l={l} items={[{ label: t("nav.stories") }]} />} />
    <div className="wrap grid gap-x-12 gap-y-16 pb-28 lg:grid-cols-6">{items.map((s, i) => <Link key={s.slug} href={`/${l}/stories/${s.slug}`} className={`zoom group block ${i === 0 ? "lg:col-span-4 lg:row-span-2" : i < 3 ? "lg:col-span-2" : "lg:col-span-3"}`}><div className={`shot ${i === 0 ? "aspect-[4/3]" : "aspect-[3/2]"}`}><Image src={s.image} alt={alts[i]} fill sizes="(max-width: 1024px) 100vw, 56rem" quality={60} preload={i === 0} /></div><p className="mt-4 text-soft">{fmtDate(s.date, l)}</p><h2 className={`mt-1 group-hover:text-green ${i === 0 ? "d2" : "d3"}`}>{pick(s.title, l)}</h2><p className="mt-2 text-soft">{pick(s.excerpt, l)}</p></Link>)}</div>
    <ClosingBand l={l} title={t("dest.closing")} text={t("dest.closingText")} /></>);
}
