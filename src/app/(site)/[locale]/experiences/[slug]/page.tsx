import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Journey } from "@/components/site/cards";
import { Star } from "@/components/site/marks";
import { ClosingBand, Crumbs, PhotoHead } from "@/components/site/page-parts";
import { WhatsApp } from "@/components/site/whatsapp";
import { altFor, getJourneys } from "@/lib/cards";
import { getT, localeOf } from "@/lib/i18n";
import { pick } from "@/lib/locales";
import { rank } from "@/lib/recommend";
import { meta } from "@/lib/seo";
import { getItem } from "@/lib/site";
type P = { params: Promise<{ locale: string; slug: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { const l = await localeOf(params), e = await getItem("experience", (await params).slug); return e ? meta(l, `/experiences/${e.slug}`, pick(e.seoTitle, l) || pick(e.name, l), pick(e.seoDescription, l) || pick(e.body, l), { image: e.image }) : {}; }
export default async function Page({ params }: P) {
  const l = await localeOf(params), { slug } = await params;
  const [t, e, all] = await Promise.all([getT(l), getItem("experience", slug), getJourneys(l)]);
  if (!e) notFound();
  const js = rank(all, Object.fromEntries(e.tags.map((x, i) => [x, e.tags.length - i])), 6);
  return (<>
    <PhotoHead image={e.image} alt={await altFor(e.image, l, pick(e.name, l))} title={pick(e.name, l)} text={pick(e.summary, l)} crumbs={<Crumbs l={l} light items={[{ label: t("menu.styles"), path: "/experiences" }, { label: pick(e.name, l) }]} />} />
    <section className="wrap grid gap-12 py-16 lg:grid-cols-[1.5fr_1fr] lg:gap-20 lg:py-24"><div><p className="text-[clamp(1.25rem,1.9vw,1.6rem)] leading-relaxed">{pick(e.body, l)}</p><div className="mt-8 flex flex-wrap gap-3"><Link href={`/${l}/plan?like=${e.tags[0] ?? ""}`} className="btn btn-primary">{t("cta.planMy")}</Link><WhatsApp slug={slug} lines={[{ label: t("search.style"), value: pick(e.name, l) }]} /></div></div>
      <div><h2 className="d3">{t("exp.ideas")}</h2><ul className="mt-4">{e.points.map((x, i) => <li key={i} className="flex gap-3 border-t border-line py-3.5 last:border-b"><Star className="mt-1.5 size-3 shrink-0 text-star" />{pick(x, l)}</li>)}</ul></div></section>
    {js.length > 0 && <section className="band bg-mist"><div className="wrap"><h2 className="d2">{t("exp.journeys")}</h2><div className="mt-10 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">{js.map((j) => <Journey key={j.slug} j={j} level={3} />)}</div></div></section>}
    <ClosingBand l={l} title={t("dest.closing")} text={t("dest.closingText")} /></>);
}
