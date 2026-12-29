import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Journey } from "@/components/site/cards";
import { LeadForm } from "@/components/site/lead-form";
import { Star } from "@/components/site/marks";
import { Crumbs, Faq, PhotoHead } from "@/components/site/page-parts";
import { WhatsApp } from "@/components/site/whatsapp";
import { altFor, getJourneys } from "@/lib/cards";
import { getT, localeOf } from "@/lib/i18n";
import { pick } from "@/lib/locales";
import { JsonLd, meta } from "@/lib/seo";
import { getItem, listContent, SITE_URL } from "@/lib/site";
type P = { params: Promise<{ locale: string; slug: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { const l = await localeOf(params), s = await getItem("service", (await params).slug); return s ? meta(l, `/services/${s.slug}`, pick(s.seoTitle, l) || pick(s.name, l), pick(s.seoDescription, l) || pick(s.body, l), { image: s.image }) : {}; }
const TAG: Record<string, string> = { "umrah-hajj": "faith", "corporate-travel": "business", mice: "business", "schools-universities": "study" };
export default async function Page({ params }: P) {
  const l = await localeOf(params), { slug } = await params;
  const [t, s, all, faqs] = await Promise.all([getT(l), getItem("service", slug), getJourneys(l), listContent("faq")]);
  if (!s) notFound();
  const name = pick(s.name, l), biz = s.group === "business";
  const js = TAG[slug] ? all.filter((j) => j.tags.includes(TAG[slug])).slice(0, 3) : [];
  const qs = faqs.filter((f) => (s.group === "faith" ? ["faith", "price"] : biz ? ["business"] : ["price", "planning"]).includes(f.topic)).slice(0, 4);
  return (<>
    <PhotoHead image={s.image} alt={await altFor(s.image, l, name)} title={name} text={pick(s.summary, l)} crumbs={<Crumbs l={l} light items={[{ label: t(biz ? "nav.business" : "nav.services"), path: biz ? "/business" : "/services" }, { label: name }]} />} />
    <section className="wrap grid gap-14 py-16 lg:grid-cols-[1.3fr_1fr] lg:gap-20 lg:py-24">
      <div><p className="text-[clamp(1.2rem,1.8vw,1.5rem)] leading-relaxed">{pick(s.body, l)}</p>
        <h2 className="d3 mt-12">{t("svc.covers")}</h2><ul className="mt-4">{s.points.map((x, i) => <li key={i} className="flex gap-3 border-t border-line py-3.5 last:border-b"><Star className="mt-1.5 size-3 shrink-0 text-star" />{pick(x, l)}</li>)}</ul>
        {qs.length > 0 && <><h2 className="d3 mb-4 mt-14">{t("p.faq")}</h2><Faq items={qs.map((f) => ({ q: pick(f.q, l), a: pick(f.a, l) }))} /></>}</div>
      <div className="border-t-4 border-green bg-mist p-6 sm:p-8 lg:self-start">{biz ? <><h2 className="d3">{t("co.title")}</h2><p className="mb-6 mt-2 text-soft">{t("co.text")}</p><Link href={`/${l}/business/request?for=${slug === "schools-universities" ? "school" : slug === "mice" ? "conference" : "trip"}`} className="btn btn-primary w-full">{t("co.cta")}</Link></> : <><h2 className="d3">{t("svc.ask")}</h2><p className="mb-6 mt-2 text-soft">{t("p.quoteText")}</p><LeadForm cols={false} extras={["dates", "travellers", "message"]} base={{ kind: "quote", details: { service: slug } }} /></>}<WhatsApp className="btn btn-line mt-3 w-full" slug={slug} lines={[{ label: t("wa.service"), value: name }]} /></div>
    </section>
    {js.length > 0 && <section className="band bg-mist"><div className="wrap"><h2 className="d2">{t("exp.journeys")}</h2><div className="mt-10 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">{js.map((j) => <Journey key={j.slug} j={j} level={3} />)}</div></div></section>}
    <JsonLd data={{ "@context": "https://schema.org", "@type": "Service", name, description: pick(s.summary, l), provider: { "@id": `${SITE_URL}/#org` }, url: `${SITE_URL}/${l}/services/${slug}` }} /></>);
}
