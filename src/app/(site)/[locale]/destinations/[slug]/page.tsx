import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Journey, Place } from "@/components/site/cards";
import { Gallery } from "@/components/site/gallery";
import { Star } from "@/components/site/marks";
import { ClosingBand, Crumbs, PhotoHead } from "@/components/site/page-parts";
import { SaveButton } from "@/components/site/shelf";
import { WhatsApp } from "@/components/site/whatsapp";
import { altFor, getJourneys, getPlaces } from "@/lib/cards";
import { getT, localeOf } from "@/lib/i18n";
import { pick } from "@/lib/locales";
import { JsonLd, meta } from "@/lib/seo";
import { getItem, SITE_URL } from "@/lib/site";
type P = { params: Promise<{ locale: string; slug: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { const l = await localeOf(params), d = await getItem("destination", (await params).slug); return d ? meta(l, `/destinations/${d.slug}`, pick(d.seoTitle, l) || `${pick(d.name, l)}: ${pick(d.tagline, l)}`, pick(d.seoDescription, l) || pick(d.intro, l), { image: d.image }) : {}; }
export default async function Page({ params }: P) {
  const l = await localeOf(params), { slug } = await params;
  const [t, d, journeys, places] = await Promise.all([getT(l), getItem("destination", slug), getJourneys(l), getPlaces(l)]);
  if (!d) notFound();
  const name = pick(d.name, l), here = journeys.filter((j) => j.dest.includes(slug));
  const near = places.filter((p) => p.slug !== slug && p.region === d.region).map((p) => ({ p, s: p.tags.filter((x) => d.tags.includes(x as never)).length })).sort((a, b) => b.s - a.s).slice(0, 4).map((x) => x.p);
  const shots = await Promise.all([d.image, ...d.gallery].map(async (src) => ({ src, alt: await altFor(src, l, name) })));
  return (
    <>
      <PhotoHead image={d.image} alt={shots[0].alt} title={name} text={pick(d.tagline, l)} crumbs={<Crumbs l={l} light items={[{ label: t(d.region === "egypt" ? "nav.egypt" : "nav.world"), path: d.region === "egypt" ? "/egypt" : "/world" }, { label: name }]} />} />
      <section className="wrap grid gap-12 py-16 lg:grid-cols-[1.5fr_1fr] lg:gap-20 lg:py-24">
        <div><p className="text-[clamp(1.3rem,2vw,1.7rem)] leading-relaxed">{pick(d.intro, l)}</p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3"><Link href={`/${l}/plan?to=${slug}`} className="btn btn-primary">{t("dest.plan", { x: name })}</Link><WhatsApp slug={slug} lines={[{ label: t("search.to"), value: name }]} /><SaveButton id={`destination:${slug}`} name={name} label /></div></div>
        <div><dl className="facts"><dt>{t("place.best")}</dt><dd>{pick(d.bestTime, l)}</dd><dt>{t("place.stay")}</dt><dd>{pick(d.idealStay, l)}</dd></dl>
          <h2 className="d3 mt-9">{t("place.see")}</h2><ul className="mt-4 space-y-2.5">{d.highlights.map((h, i) => <li key={i} className="flex gap-3"><Star className="mt-1.5 size-3 shrink-0 text-star" />{pick(h, l)}</li>)}</ul></div>
      </section>
      {shots.length > 1 && <section className="wrap pb-20"><Gallery shots={shots} /></section>}
      <section className="band bg-mist"><div className="wrap"><h2 className="d2">{t("place.journeys", { x: name })}</h2>
        {here.length ? <div className="mt-10 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">{here.map((j) => <Journey key={j.slug} j={j} level={3} />)}</div> : <p className="lead mt-4">{t("place.none", { x: name })} <Link className="link" href={`/${l}/plan?to=${slug}`}>{t("cta.plan")}</Link></p>}</div></section>
      <section className="band"><div className="wrap"><h2 className="d2">{t("place.near")}</h2><div className="rail mt-9">{near.map((p) => <div key={p.slug} className="w-[72vw] max-w-72 sm:w-72"><Place p={p} tall sizes="18rem" /></div>)}</div></div></section>
      <ClosingBand l={l} title={t("dest.closing")} text={t("dest.closingText")} />
      <JsonLd data={{ "@context": "https://schema.org", "@type": "TouristDestination", name, description: pick(d.intro, l), image: `${SITE_URL}${d.image}`, url: `${SITE_URL}/${l}/destinations/${slug}` }} />
    </>
  );
}
