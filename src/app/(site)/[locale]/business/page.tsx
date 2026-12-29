import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Star } from "@/components/site/marks";
import { Crumbs, PhotoHead } from "@/components/site/page-parts";
import { WhatsApp } from "@/components/site/whatsapp";
import { altFor, getJourneys } from "@/lib/cards";
import { getT, localeOf } from "@/lib/i18n";
import { pick } from "@/lib/locales";
import { meta } from "@/lib/seo";
import { listContent } from "@/lib/site";
type P = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { const l = await localeOf(params), t = await getT(l); return meta(l, "/business", t("biz.title"), t("biz.text"), { image: "/media/conference.jpg" }); }
export default async function Page({ params }: P) {
  const l = await localeOf(params);
  const [t, all, js] = await Promise.all([getT(l), listContent("service"), getJourneys(l)]);
  const items = all.filter((s) => s.group === "business");
  const alts = await Promise.all(items.map((s) => altFor(s.image, l, pick(s.name, l))));
  const ideas = js.filter((j) => j.tags.includes("business") || j.tags.includes("study"));
  return (<>
    <PhotoHead image="/media/conference.jpg" alt={await altFor("/media/conference.jpg", l)} title={t("biz.title")} text={t("biz.text")} crumbs={<Crumbs l={l} light items={[{ label: t("nav.business") }]} />}><div className="mt-8 flex flex-wrap gap-3"><Link href={`/${l}/business/request`} className="btn btn-primary">{t("co.cta")}</Link><WhatsApp lines={[{ label: t("wa.service"), value: t("nav.business") }]} /></div></PhotoHead>
    <div className="wrap band space-y-24">{items.map((s, i) => <section key={s.slug} className="grid items-center gap-10 lg:grid-cols-2 lg:gap-20"><div className={`shot ${i % 2 ? "arch aspect-[4/5] max-w-[28rem] justify-self-center lg:order-2" : "aspect-[5/4]"} w-full`}><Image src={s.image} alt={alts[i]} fill sizes="(max-width: 1024px) 100vw, 40rem" quality={60} /></div><div><h2 className="d2">{pick(s.name, l)}</h2><p className="lead mt-4">{pick(s.body, l)}</p><ul className="mt-6 space-y-2.5">{s.points.map((x, k) => <li key={k} className="flex gap-3"><Star className="mt-1.5 size-3 shrink-0 text-star" />{pick(x, l)}</li>)}</ul><Link href={`/${l}/services/${s.slug}`} className="link mt-6 inline-block">{t("biz.more")}<span className="sr-only">: {pick(s.name, l)}</span></Link></div></section>)}</div>
    {ideas.length > 0 && <section className="band on-dark bg-night text-white"><div className="wrap"><h2 className="d2">{t("biz.ideas")}</h2><div className="mt-8">{ideas.map((j) => <Link key={j.slug} href={`/${l}/journeys/${j.slug}`} className="group grid gap-x-10 gap-y-1 border-t border-white/30 py-7 last:border-b md:grid-cols-2"><span className="d3 underline-offset-8 group-hover:underline">{j.title}</span><span className="text-[#d5e4ea]">{j.summary}</span></Link>)}</div></div></section>}
    <section className="bg-mint"><div className="wrap grid gap-10 py-20 lg:grid-cols-[1fr_1.4fr]"><h2 className="d2">{t("biz.how")}</h2><ol className="grid gap-8 sm:grid-cols-3">{([1, 2, 3] as const).map((n) => <li key={n}><h3 className="text-xl font-semibold">{n}. {t(`biz.how${n}`)}</h3><p className="mt-2 text-soft">{t(`biz.how${n}Text`)}</p></li>)}</ol><Link href={`/${l}/business/request`} className="btn btn-primary lg:col-start-2 lg:justify-self-start">{t("co.cta")}</Link></div></section></>);
}
