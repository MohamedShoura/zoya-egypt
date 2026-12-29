import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Hero } from "@/components/site/hero";
import { WorldMap } from "@/components/site/maps";
import { Comet, Star } from "@/components/site/marks";
import { SearchPanel } from "@/components/site/search-panel";
import { Sentence } from "@/components/site/sentence";
import { FeaturedJourneys } from "@/components/site/featured";
import { Traveller } from "@/components/site/traveller";
import { WhatsApp } from "@/components/site/whatsapp";
import { PARTNERS } from "@/content/seed/rest";
import { altFor, getJourneys, getPlaces } from "@/lib/cards";
import { getT, localeOf } from "@/lib/i18n";
import { fmtDate, pick } from "@/lib/locales";
import { meta } from "@/lib/seo";
import { getFlags, getSettings, listContent } from "@/lib/site";
import { TAGS, type Tag } from "@/lib/tags";

type P = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const l = await localeOf(params);
  const { seo } = await getSettings();
  return meta(l, "", l === "ar" ? seo.titleAr : seo.titleEn, l === "ar" ? seo.descriptionAr : seo.descriptionEn, { absolute: true });
}
export default async function Home({ params }: P) {
  const l = await localeOf(params);
  const [t, places, journeys, s, flags, stories, words, business] = await Promise.all([getT(l), getPlaces(l), getJourneys(l), getSettings(), getFlags(), listContent("story"), listContent("testimonial"), listContent("service")]);
  const h = (p: string) => `/${l}${p}`;
  const ar = l === "ar";
  const egypt = places.filter((p) => p.region === "egypt"), world = places.filter((p) => p.region === "world");
  const opt = (x: typeof places) => x.map((p) => ({ value: p.slug, label: p.name }));
  const used = new Set(journeys.flatMap((j) => j.tags));
  const tags = (Object.keys(TAGS) as Tag[]).filter((k) => used.has(k)).map((k) => ({ value: k, label: TAGS[k][l] }));
  const scenes = await Promise.all(([["pyramids", "/media/giza.jpg", "/destinations/giza"], ["nile", "/media/nile-cruise.jpg", "/journeys/cairo-and-the-nile"], ["sea", "/media/reef.jpg", "/destinations/sharm-el-sheikh"], ["desert", "/media/white-desert.jpg", "/destinations/white-desert"]] as const).map(async ([k, image, href]) => ({ key: k, label: t(`scene.${k}`), line: t(`scene.${k}Line`), image, alt: await altFor(image, l, t(`scene.${k}`)), href: h(href) })));
  const biz = business.filter((x) => x.group === "business");
  const panels = ["giza", "luxor", "aswan", "sharm-el-sheikh", "siwa", "alexandria"].flatMap((x) => egypt.find((p) => p.slug === x) ?? []);
  const [lead, ...more] = stories;
  return (
    <>
      <Hero title={ar ? s.home.heroTitleAr : s.home.heroTitleEn} text={ar ? s.home.heroTextAr : s.home.heroTextEn} scenes={scenes} />
      <SearchPanel places={{ egypt: opt(egypt), world: opt(world) }} tags={tags} />

      <section className="band">
        <div className="wrap">
          <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr] lg:items-end"><h2 className="d2 max-w-[12em]">{t("home.egypt")}</h2><p className="lead">{t("home.egyptText")}</p></div>
          <div className="panels on-dark mt-12 hidden md:flex">
            {panels.map((p) => (
              <Link key={p.slug} href={h(`/destinations/${p.slug}`)} className="text-white">
                <Image src={p.image} alt={p.alt} fill sizes="(max-width: 1100px) 60vw, 46rem" quality={60} className="object-cover" />
                <span aria-hidden className="absolute inset-0 bg-[linear-gradient(to_top,rgb(6_22_34/.8),transparent_55%)]" />
                <span className="absolute inset-x-0 bottom-0 block p-5 xl:p-6"><span className="d3 name block max-w-full">{p.name}</span><span className="more mt-1 block h-14 w-72 max-w-none">{p.tagline}</span></span>
              </Link>
            ))}
          </div>
          <div className="rail mt-9 md:hidden">
            {panels.map((p) => <Link key={p.slug} href={h(`/destinations/${p.slug}`)} className="on-dark relative block h-[25rem] w-[76vw] max-w-80 text-white"><Image src={p.image} alt={p.alt} fill sizes="80vw" quality={60} className="object-cover" /><span aria-hidden className="absolute inset-0 bg-[linear-gradient(to_top,rgb(6_22_34/.85),transparent_60%)]" /><span className="absolute inset-x-0 bottom-0 block p-5"><span className="d3 block">{p.name}</span><span className="mt-1 block">{p.tagline}</span></span></Link>)}
          </div>
          <Link href={h("/egypt")} className="link mt-8 inline-block">{t("home.egyptAll")}</Link>
        </div>
      </section>

      <section className="on-dark band overflow-hidden bg-night text-white">
        <div className="wrap"><h2 className="d2 max-w-[14em]">{t("home.world")}</h2><p className="lead mt-4">{t("home.worldText")}</p><div className="mt-10"><WorldMap places={world} /></div></div>
      </section>

      <section className="band"><div className="wrap"><FeaturedJourneys journeys={journeys.filter((j) => j.featured).slice(0, 4)} title={t("home.journeys")} text={t("home.journeysText")} all={t("home.journeysAll")} /></div></section>

      <section className="band bg-mist"><div className="wrap"><div className="mb-12 max-w-3xl"><h2 className="d2">{t("trav.title")}</h2><p className="lead mt-4">{t("trav.text")}</p></div><Traveller journeys={journeys} /></div></section>

      <section className="band relative overflow-hidden"><Comet className="pointer-events-none absolute -bottom-4 end-[2%] hidden w-[30rem] text-green/60 lg:block" /><div className="wrap relative"><Sentence places={opt([...egypt, ...world])} /></div></section>

      {biz.length > 0 && (
        <section className="on-dark bg-forest text-white">
          <div className="grid lg:grid-cols-[1.15fr_1fr]">
            <div className="shot parallax min-h-[22rem] lg:min-h-[44rem]"><Image src="/media/conference.jpg" alt={await altFor("/media/conference.jpg", l)} fill sizes="(max-width: 1024px) 100vw, 55vw" quality={60} /></div>
            <div className="flex flex-col justify-center px-[clamp(1.25rem,4.5vw,4rem)] py-16 lg:py-24"><h2 className="d2">{t("home.business")}</h2><p className="lead mt-4 !text-[#dcebe4]">{t("home.businessText")}</p>
              <ul className="mt-8">{biz.map((x) => <li key={x.slug} className="border-t border-white/30 last:border-b"><Link href={h(`/services/${x.slug}`)} className="block py-5 underline-offset-4 hover:underline"><span className="text-xl font-semibold">{pick(x.name, l)}</span><span className="mt-1 block text-[#dcebe4]">{pick(x.summary, l)}</span></Link></li>)}</ul>
              <div className="mt-9"><Link href={h("/business/request")} className="btn btn-white">{t("co.cta")}</Link></div></div>
          </div>
        </section>
      )}

      <section className="band">
        <div className="wrap grid gap-14 lg:grid-cols-[1fr_1.5fr] lg:gap-20">
          <div><h2 className="d2">{t("why.title")}</h2><p className="lead mt-4">{t("why.text")}</p><Link href={h("/about")} className="link mt-6 inline-block">{t("why.link")}</Link></div>
          <dl className="grid gap-x-12 gap-y-10 sm:grid-cols-2">{([1, 2, 3, 4] as const).map((n) => <div key={n}><dt className="d3 flex items-start gap-3"><Star className="mt-2 size-4 shrink-0 text-star" />{t(`why.${n}`)}</dt><dd className="mt-2 ps-7 text-soft">{t(`why.${n}Text`)}</dd></div>)}</dl>
        </div>
        {words.length > 0 && <div className="wrap mt-20"><h2 className="d2">{t("home.words")}</h2><div className="mt-8 grid gap-10 md:grid-cols-2">{words.slice(0, 4).map((w) => <figure key={w.id} className="border-s-4 border-green ps-6"><blockquote className="text-xl leading-relaxed">{pick(w.text, l)}</blockquote><figcaption className="mt-4 text-soft"><strong className="font-semibold text-ink">{w.name}</strong>, {pick(w.context, l)}</figcaption></figure>)}</div></div>}
        {flags.partnersWall && <div className="wrap mt-20 border-t border-line pt-10"><h2 className="text-xl font-semibold">{t("home.partners")}</h2><ul className="mt-4 flex flex-wrap gap-x-8 gap-y-2 text-lg text-soft" lang="en" dir="ltr">{PARTNERS.map((p) => <li key={p}>{p}</li>)}</ul></div>}
      </section>

      {lead && (
        <section className="band bg-mist">
          <div className="wrap"><div className="flex flex-wrap items-end justify-between gap-4"><h2 className="d2">{t("home.stories")}</h2><Link href={h("/stories")} className="link">{t("home.storiesAll")}</Link></div>
            <div className="mt-12 grid gap-12 lg:grid-cols-[1.5fr_1fr] lg:gap-16">
              <Link href={h(`/stories/${lead.slug}`)} className="zoom group block"><div className="shot aspect-[3/2]"><Image src={lead.image} alt={await altFor(lead.image, l)} fill sizes="(max-width: 1024px) 100vw, 50rem" quality={60} /></div><h3 className="d2 mt-6 !text-[clamp(1.9rem,3.2vw,3rem)] group-hover:text-green">{pick(lead.title, l)}</h3><p className="lead mt-3">{pick(lead.excerpt, l)}</p></Link>
              <div>{more.slice(0, 4).map((x) => <Link key={x.slug} href={h(`/stories/${x.slug}`)} className="group block border-t border-line py-6 last:border-b"><p className="text-soft">{fmtDate(x.date, l)}</p><h3 className="d3 mt-1 group-hover:text-green">{pick(x.title, l)}</h3><p className="mt-1 text-soft">{pick(x.excerpt, l)}</p></Link>)}</div>
            </div></div>
        </section>
      )}

      <section className="on-dark relative isolate overflow-hidden bg-night text-white">
        <Image src="/media/aswan.jpg" alt="" fill sizes="100vw" quality={60} className="-z-20 object-cover" /><div aria-hidden className="absolute inset-0 -z-10 bg-night/72" />
        <div className="wrap band text-center"><h2 className="d1 mx-auto max-w-[11em]">{ar ? s.home.closingTitleAr : s.home.closingTitleEn}</h2>
          <div className="mt-10 flex flex-wrap justify-center gap-3"><Link href={h("/plan")} className="btn btn-primary">{t("cta.requestQuote")}</Link><WhatsApp /><Link href={h("/contact")} className="btn btn-line">{t("cta.expert")}</Link><Link href={h("/contact?topic=consultation#form")} className="btn btn-line">{t("cta.consult")}</Link></div></div>
      </section>
    </>
  );
}
