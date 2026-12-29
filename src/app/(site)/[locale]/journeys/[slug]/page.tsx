import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Journey } from "@/components/site/cards";
import { PdfLink, Share, TrackView } from "@/components/site/bits";
import { Gallery } from "@/components/site/gallery";
import { LeadForm } from "@/components/site/lead-form";
import { Star } from "@/components/site/marks";
import { Crumbs, Faq, PhotoHead } from "@/components/site/page-parts";
import { RouteMap } from "@/components/site/route-map";
import { CompareButton, SaveButton } from "@/components/site/shelf";
import { WhatsApp } from "@/components/site/whatsapp";
import { altFor, getJourneys } from "@/lib/cards";
import { getT, localeOf } from "@/lib/i18n";
import { fmtDate, fmtMoney, pick } from "@/lib/locales";
import { JsonLd, meta } from "@/lib/seo";
import { getItem, listContent, publicPrice, SITE_URL } from "@/lib/site";

type P = { params: Promise<{ locale: string; slug: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const l = await localeOf(params), j = await getItem("journey", (await params).slug);
  return j ? meta(l, `/journeys/${j.slug}`, pick(j.seoTitle, l) || pick(j.title, l), pick(j.seoDescription, l) || pick(j.summary, l), { image: j.image }) : {};
}
export default async function Page({ params }: P) {
  const l = await localeOf(params), { slug } = await params;
  const [t, j, cards, faqs] = await Promise.all([getT(l), getItem("journey", slug), getJourneys(l), listContent("faq")]);
  if (!j) notFound();
  const me = cards.find((c) => c.slug === slug)!;
  const price = publicPrice(j);
  const priceText = price ? t("price.from", { x: fmtMoney(price, j.currency, l) }) : t("price.request");
  const duration = t(j.nights === 1 ? "duration.one" : "duration", { d: j.days, n: j.nights });
  const daily = j.itinerary.length === j.days;
  const related = cards.filter((c) => c.slug !== slug).map((c) => ({ c, s: c.tags.filter((x) => j.tags.includes(x as never)).length + 2 * c.dest.filter((x) => j.destinations.includes(x)).length })).sort((a, b) => b.s - a.s).slice(0, 3).map((x) => x.c);
  const shots = await Promise.all([j.image, ...j.gallery].map(async (src) => ({ src, alt: await altFor(src, l, pick(j.title, l)) })));
  const wa = [{ label: t("wa.journey"), value: pick(j.title, l) }, { label: t("compare.duration"), value: duration }];
  const list = (x: { en: string; ar: string }[]) => <ul className="mt-4 space-y-2.5">{x.map((i, n) => <li key={n} className="flex gap-3"><Star className="mt-1.5 size-3 shrink-0 text-star" /><span>{pick(i, l)}</span></li>)}</ul>;
  const facts = (["hotels", "rooms", "meals", "flights", "transfers", "tours", "cancellation"] as const).filter((k) => pick(j[k], l));
  const faq = faqs.filter((f) => ["price", "planning"].includes(f.topic) || (f.topic === "faith" && j.tags.includes("faith")) || (f.topic === "business" && j.tags.includes("business"))).slice(0, 5);
  return (
    <>
      <TrackView name="package_view" slug={slug} />
      <PhotoHead image={j.image} alt={shots[0].alt} title={pick(j.title, l)} text={pick(j.summary, l)} crumbs={<Crumbs l={l} light items={[{ label: t("nav.journeys"), path: "/journeys" }, { label: pick(j.title, l) }]} />}><p className="mt-6 text-lg font-semibold">{duration} · {me.places.join(l === "ar" ? "، " : ", ")}</p></PhotoHead>
      <div className="wrap grid gap-14 py-14 lg:grid-cols-[1fr_24rem] lg:gap-20 lg:py-20">
        <div className="min-w-0">
          <div className="flex flex-wrap gap-x-7 gap-y-1 border-b border-line pb-5"><SaveButton id={`journey:${slug}`} name={pick(j.title, l)} label /><CompareButton slug={slug} name={pick(j.title, l)} /><PdfLink url={`/${l}/journeys/${slug}/pdf`} slug={slug} /><Share title={pick(j.title, l)} /></div>
          {j.itinerary.length > 0 && (
            <section className="mt-12"><h2 className="d2">{t(daily ? "p.days" : "p.stages")}</h2><p className="mt-3 max-w-[60ch] text-soft">{t("p.suggested")}</p>
              <ol className="mt-9 border-s border-green ps-8">{j.itinerary.map((d, n) => <li key={n} className="relative pb-9 last:pb-0"><Star className="absolute -start-[2.65rem] top-1.5 size-5 text-green" />{daily && <p className="font-semibold text-green">{t("p.day", { n: n + 1 })}</p>}<h3 className="d3">{pick(d.title, l)}</h3><p className="mt-1.5 max-w-[60ch] text-soft">{pick(d.text, l)}</p></li>)}</ol></section>
          )}
          <section className="mt-16 grid gap-10 sm:grid-cols-2"><div><h2 className="d3">{t("p.included")}</h2>{list(j.included)}</div><div><h2 className="d3">{t("p.excluded")}</h2>{list(j.excluded)}</div></section>
          <section className="mt-16"><h2 className="d3">{t("p.facts")}</h2><dl className="facts mt-5">{facts.map((k) => <div key={k} className="contents"><dt>{t(`p.${k}`)}</dt><dd>{pick(j[k], l)}</dd></div>)}<dt>{t("p.dates")}</dt><dd>{j.dates.filter((d) => d >= new Date().toISOString().slice(0, 10)).map((d) => fmtDate(d, l)).join(" · ") || t("p.datesOpen")}</dd></dl></section>
          <section className="mt-16 bg-mist p-7 sm:p-10"><h2 className="d3">{t("p.priceTitle")}</h2><p className="mt-2 max-w-[60ch] text-soft">{t("p.priceText")}</p>{list(j.priceFactors)}{j.options.length > 0 && <><h3 className="mt-8 text-lg font-semibold">{t("p.options")}</h3>{list(j.options)}</>}</section>
          {j.video && <section className="mt-16"><h2 className="d3">{t("p.video")}</h2><video controls preload="none" poster={j.image} className="mt-5 w-full"><source src={j.video} /></video></section>}
          <section className="mt-16"><h2 className="d3 mb-5">{t("p.gallery")}</h2><Gallery shots={shots} /></section>
          <RouteMap l={l} slugs={j.destinations} />
          <section className="mt-16"><h2 className="d3 mb-5">{t("p.faq")}</h2><Faq items={faq.map((f) => ({ q: pick(f.q, l), a: pick(f.a, l) }))} /></section>
        </div>
        <aside id="quote" className="scroll-mt-24"><div className="border-t-4 border-green bg-mist p-6 sm:p-7 lg:sticky lg:top-24 lg:max-h-[calc(100svh-7rem)] lg:overflow-y-auto"><p className="text-soft">{t("p.quoteLabel")}</p><h2 className="d3">{priceText}</h2><p className="mb-6 mt-2 text-soft">{t("p.quoteText")}</p><LeadForm cols={false} extras={["dates", "travellers", "message"]} submit={t("cta.quote")} base={{ kind: "quote", journey: slug, destinations: j.destinations }} /><WhatsApp className="btn btn-line mt-3 w-full" slug={slug} lines={wa} /></div></aside>
      </div>
      <section className="band bg-mist"><div className="wrap"><h2 className="d2">{t("p.related")}</h2><div className="mt-10 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">{related.map((c) => <Journey key={c.slug} j={c} level={3} />)}</div></div></section>
      <div data-bar className="no-print fixed inset-x-0 bottom-[4.25rem] z-20 flex gap-2 border-t border-line bg-white p-3 pe-3 lg:hidden"><Link href="#quote" className="btn btn-primary flex-1">{t("cta.quote")}</Link><WhatsApp className="btn btn-line px-4" slug={slug} lines={wa} label={t("cta.whatsapp")} /></div>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "TouristTrip", name: pick(j.title, l), description: pick(j.summary, l), image: `${SITE_URL}${j.image}`, url: `${SITE_URL}/${l}/journeys/${slug}`, provider: { "@id": `${SITE_URL}/#org` }, itinerary: { "@type": "ItemList", itemListElement: j.itinerary.map((d, n) => ({ "@type": "ListItem", position: n + 1, name: pick(d.title, l) })) }, ...(price ? { offers: { "@type": "Offer", price, priceCurrency: j.currency } } : {}) }} />
    </>
  );
}
