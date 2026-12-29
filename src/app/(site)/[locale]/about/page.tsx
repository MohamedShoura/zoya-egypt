import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Comet, Star } from "@/components/site/marks";
import { ClosingBand, Crumbs, PhotoHead } from "@/components/site/page-parts";
import { PARTNERS } from "@/content/seed/rest";
import { altFor } from "@/lib/cards";
import { getT, localeOf } from "@/lib/i18n";
import { meta } from "@/lib/seo";
import { getFlags, getSettings } from "@/lib/site";
type P = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { const l = await localeOf(params), t = await getT(l); return meta(l, "/about", t("ab.title"), t("ab.text"), { image: "/media/cairo.jpg" }); }
export default async function Page({ params }: P) {
  const l = await localeOf(params);
  const [t, flags, s] = await Promise.all([getT(l), getFlags(), getSettings()]);
  return (<>
    <PhotoHead image="/media/cairo.jpg" alt={await altFor("/media/cairo.jpg", l)} title={t("ab.title")} text={t("ab.text")} crumbs={<Crumbs l={l} light items={[{ label: t("nav.about") }]} />} />
    <section className="wrap band grid gap-12 lg:grid-cols-[1fr_1.3fr] lg:gap-20"><h2 className="d2">{t("ab.story")}</h2><div className="space-y-5 text-[1.2rem] leading-relaxed"><p>{t("ab.story1")}</p><p>{t("ab.story2")}</p></div></section>
    <section className="on-dark band relative overflow-hidden bg-night text-white"><Comet className="absolute end-[3%] top-6 hidden w-96 text-[#4fc79b] lg:block" /><div className="wrap relative grid gap-14 lg:grid-cols-2 lg:gap-20"><div><h2 className="d2">{t("ab.vision")}</h2><p className="lead mt-5">{t("ab.visionText")}</p></div><div><h2 className="d2">{t("ab.mission")}</h2><p className="lead mt-5">{t("ab.missionText")}</p></div></div></section>
    <section className="wrap band grid items-center gap-14 lg:grid-cols-[1fr_1.35fr] lg:gap-20"><div className="arch ring shot mx-auto aspect-[4/5] w-full max-w-[25rem]"><Image src="/media/nile-cruise.jpg" alt={await altFor("/media/nile-cruise.jpg", l)} fill sizes="25rem" quality={60} /></div><div><h2 className="d2">{t("why.title")}</h2><dl className="mt-8">{([1, 2, 3, 4] as const).map((n) => <div key={n} className="border-t border-line py-5 last:border-b"><dt className="flex items-center gap-3 text-xl font-semibold"><Star className="size-4 text-star" />{t(`why.${n}`)}</dt><dd className="mt-1.5 ps-7 text-soft">{t(`why.${n}Text`)}</dd></div>)}</dl></div></section>
    {flags.partnersWall && <section className="band bg-mist"><div className="wrap"><h2 className="d2">{t("home.partners")}</h2><p className="lead mt-3">{t("ab.partnersText")}</p><ul className="mt-9 flex flex-wrap gap-x-10 gap-y-4 text-xl font-medium" lang="en" dir="ltr">{PARTNERS.map((p) => <li key={p}>{p}</li>)}</ul></div></section>}
    <section className="wrap band grid gap-12 md:grid-cols-2"><div><h2 className="d3">{t("ab.work")}</h2><p className="mt-3 text-soft">{t("ab.workText")}</p><a href={`mailto:${s.contact.email}?subject=${encodeURIComponent(t("ab.workSubject"))}`} className="link mt-3 inline-flex min-h-11 items-center">{s.contact.email}</a></div><div><h2 className="d3">{t("ab.partner")}</h2><p className="mt-3 text-soft">{t("ab.partnerText")}</p><Link href={`/${l}/business/request`} className="link mt-3 inline-flex min-h-11 items-center">{t("co.title")}</Link></div></section>
    <ClosingBand l={l} title={t("dest.closing")} text={t("dest.closingText")} /></>);
}
