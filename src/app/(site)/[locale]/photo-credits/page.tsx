import type { Metadata } from "next";
import Image from "next/image";
import { Crumbs, PlainHead } from "@/components/site/page-parts";
import media from "@/content/media.json";
import { getT, localeOf } from "@/lib/i18n";
import { meta } from "@/lib/seo";
type Credit = { path: string; alt: { en: string; ar: string }; credit: string; license: string; licenseUrl: string; source: string };
const MEDIA = media as Credit[];
type P = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { const l = await localeOf(params), t = await getT(l); return meta(l, "/photo-credits", t("foot.credits"), t("cr.text"), { index: false }); }
export default async function Page({ params }: P) {
  const l = await localeOf(params), t = await getT(l);
  return (<><PlainHead title={t("foot.credits")} text={t("cr.text")} crumbs={<Crumbs l={l} items={[{ label: t("foot.credits") }]} />} /><ul className="wrap grid gap-x-8 gap-y-6 pb-28 sm:grid-cols-2 lg:grid-cols-3">{MEDIA.map((m) => <li key={m.path} className="flex gap-4 border-t border-line pt-4"><div className="shot size-20 shrink-0"><Image src={m.path} alt="" fill sizes="5rem" quality={60} /></div><div className="min-w-0"><p className="font-medium">{m.alt[l]}</p><p className="break-words text-[.95rem] text-soft" dir="ltr">{m.credit}, <a className="underline" rel="noopener noreferrer license" target="_blank" href={m.licenseUrl}>{m.license}</a>, <a className="underline" rel="noopener noreferrer" target="_blank" href={m.source}>{t("cr.source")}</a></p></div></li>)}</ul></>);
}
