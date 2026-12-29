import type { Metadata } from "next";
import { Crumbs, PlainHead } from "@/components/site/page-parts";
import { LEGAL } from "@/content/legal";
import { getT, localeOf } from "@/lib/i18n";
import { fmtDate } from "@/lib/locales";
import { meta } from "@/lib/seo";
type P = { params: Promise<{ locale: string }> };
const d = LEGAL.privacy;
export async function generateMetadata({ params }: P): Promise<Metadata> { const l = await localeOf(params); return meta(l, "/privacy", d.title[l], d.intro[l]); }
export default async function Page({ params }: P) {
  const l = await localeOf(params), t = await getT(l);
  return (<><PlainHead title={d.title[l]} text={d.intro[l]} crumbs={<Crumbs l={l} items={[{ label: d.title[l] }]} />} /><div className="wrap pb-28"><div className="prose-z max-w-[44rem]">{d.body.map((s) => <section key={s.h.en}><h2>{s.h[l]}</h2>{s.p.map((p) => <p key={p.en} className="mt-3">{p[l]}</p>)}</section>)}<p className="text-soft">{t("legal.updated")} {fmtDate(d.updated, l)}</p></div></div></>);
}
