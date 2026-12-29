import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Share } from "@/components/site/bits";
import { Journey } from "@/components/site/cards";
import { ClosingBand, Crumbs, PhotoHead } from "@/components/site/page-parts";
import { altFor, getJourneys } from "@/lib/cards";
import { getT, localeOf } from "@/lib/i18n";
import { fmtDate, pick } from "@/lib/locales";
import { JsonLd, meta } from "@/lib/seo";
import { getItem, SITE_URL } from "@/lib/site";
type P = { params: Promise<{ locale: string; slug: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { const l = await localeOf(params), s = await getItem("story", (await params).slug); return s ? meta(l, `/stories/${s.slug}`, pick(s.seoTitle, l) || pick(s.title, l), pick(s.seoDescription, l) || pick(s.excerpt, l), { image: s.image, type: "article" }) : {}; }
export default async function Page({ params }: P) {
  const l = await localeOf(params), { slug } = await params;
  const [t, s, js] = await Promise.all([getT(l), getItem("story", slug), getJourneys(l)]);
  if (!s) notFound();
  const rel = js.filter((j) => s.related.includes(j.slug)).slice(0, 3);
  return (<>
    <PhotoHead image={s.image} alt={await altFor(s.image, l)} title={pick(s.title, l)} text={pick(s.excerpt, l)} crumbs={<Crumbs l={l} light items={[{ label: t("nav.stories"), path: "/stories" }, { label: pick(s.title, l) }]} />} />
    <article className="wrap py-16 lg:py-24"><div className="mx-auto max-w-[42rem]"><p className="mb-8 flex flex-wrap items-center justify-between gap-3 text-soft"><time dateTime={s.date}>{fmtDate(s.date, l)}</time><Share title={pick(s.title, l)} /></p><div className="prose-z text-[1.17rem] leading-[1.75]">{s.body.map((p, i) => { const x = pick(p, l); return x.startsWith("## ") ? <h2 key={i}>{x.slice(3)}</h2> : <p key={i}>{x}</p>; })}</div></div></article>
    {rel.length > 0 && <section className="band bg-mist"><div className="wrap"><h2 className="d2">{t("st.related")}</h2><div className="mt-10 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">{rel.map((j) => <Journey key={j.slug} j={j} level={3} />)}</div></div></section>}
    <ClosingBand l={l} title={t("dest.closing")} text={t("dest.closingText")} />
    <JsonLd data={{ "@context": "https://schema.org", "@type": "BlogPosting", headline: pick(s.title, l), description: pick(s.excerpt, l), image: `${SITE_URL}${s.image}`, datePublished: s.date, dateModified: s.updatedAt.toISOString(), inLanguage: l, author: { "@id": `${SITE_URL}/#org` }, publisher: { "@id": `${SITE_URL}/#org` } }} /></>);
}
