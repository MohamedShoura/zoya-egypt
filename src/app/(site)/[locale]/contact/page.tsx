import type { Metadata } from "next";
import Link from "next/link";
import { Phone } from "@/components/site/bits";
import { LeadForm } from "@/components/site/lead-form";
import { Crumbs, PlainHead } from "@/components/site/page-parts";
import { WhatsApp } from "@/components/site/whatsapp";
import { getT, localeOf } from "@/lib/i18n";
import { meta } from "@/lib/seo";
import { getSettings } from "@/lib/site";
type P = { params: Promise<{ locale: string }>; searchParams: Promise<{ topic?: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { const l = await localeOf(params), t = await getT(l); return meta(l, "/contact", t("ct.title"), t("ct.text")); }
export default async function Page({ params, searchParams }: P) {
  const l = await localeOf(params), call = (await searchParams).topic === "consultation";
  const [t, { contact: c }] = await Promise.all([getT(l), getSettings()]);
  const tab = "inline-flex min-h-12 items-center border-b-[3px] px-1 text-lg font-semibold";
  return (<><PlainHead title={t("ct.title")} text={t("ct.text")} crumbs={<Crumbs l={l} items={[{ label: t("nav.contact") }]} />} />
    <div className="wrap grid gap-14 pb-28 lg:grid-cols-[1fr_1.6fr] lg:gap-24">
      <div className="space-y-8 lg:order-none"><div><h2 className="text-lg font-semibold">{t("ct.talk")}</h2><p className="mt-1"><Phone n={c.phone1} className="d3 inline-flex min-h-11 items-center font-body hover:text-green" /></p><p><Phone n={c.phone2} className="d3 inline-flex min-h-11 items-center hover:text-green" /></p><div className="mt-3"><WhatsApp className="btn btn-primary" /></div></div>
        <div><h2 className="text-lg font-semibold">{t("form.email")}</h2><a className="link inline-flex min-h-11 items-center" href={`mailto:${c.email}`}>{c.email}</a></div>
        <div><h2 className="text-lg font-semibold">{t("ct.office")}</h2><p className="mt-1">{l === "ar" ? c.addressAr : c.addressEn}</p><a className="link inline-flex min-h-11 items-center" target="_blank" rel="noopener noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(c.addressEn)}`}>{t("ct.directions")}</a></div>
        <div><h2 className="text-lg font-semibold">{t("ct.group")}</h2><Link className="link inline-flex min-h-11 items-center" href={`/${l}/business/request`}>{t("co.title")}</Link></div></div>
      <section id="form" className="scroll-mt-28 border-t-4 border-green bg-mist p-6 sm:p-10"><nav aria-label={t("ct.what")} className="mb-8 flex flex-wrap gap-x-8 border-b border-line"><Link scroll={false} href={`/${l}/contact`} aria-current={!call ? "page" : undefined} className={`${tab} ${call ? "border-transparent text-soft" : "border-green text-green"}`}>{t("ct.message")}</Link><Link scroll={false} href={`/${l}/contact?topic=consultation`} aria-current={call ? "page" : undefined} className={`${tab} ${call ? "border-green text-green" : "border-transparent text-soft"}`}>{t("cta.consult")}</Link></nav>
        <h2 className="sr-only">{t(call ? "cta.consult" : "ct.message")}</h2>{call && <p className="mb-6">{t("ct.callText")}</p>}<LeadForm key={String(call)} extras={call ? ["call", "message"] : ["message"]} base={{ kind: call ? "consultation" : "contact" }} submit={call ? t("ct.callSend") : undefined} /></section>
    </div></>);
}
