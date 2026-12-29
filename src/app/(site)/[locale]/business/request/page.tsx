import type { Metadata } from "next";
import { CorporateForm } from "@/components/site/corporate-form";
import { Crumbs, PlainHead } from "@/components/site/page-parts";
import { getT, localeOf } from "@/lib/i18n";
import { meta } from "@/lib/seo";
type P = { params: Promise<{ locale: string }>; searchParams: Promise<{ for?: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { const l = await localeOf(params), t = await getT(l); return meta(l, "/business/request", t("co.title"), t("co.text")); }
export default async function Page({ params, searchParams }: P) {
  const l = await localeOf(params), t = await getT(l), f = (await searchParams).for ?? "";
  return (<><PlainHead title={t("co.title")} text={t("co.text")} crumbs={<Crumbs l={l} items={[{ label: t("nav.business"), path: "/business" }, { label: t("co.title") }]} />} /><div className="wrap pb-28"><div className="max-w-4xl"><CorporateForm defaultEvent={["trip", "conference", "school"].includes(f) ? f : ""} /></div></div></>);
}
