import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Concierge } from "@/components/site/concierge";
import { Crumbs, PlainHead } from "@/components/site/page-parts";
import { getT, localeOf } from "@/lib/i18n";
import { meta } from "@/lib/seo";
import { getFlags } from "@/lib/site";
type P = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { const l = await localeOf(params), t = await getT(l); return meta(l, "/concierge", t("ai.title"), t("ai.limits")); }
export default async function Page({ params }: P) { const l = await localeOf(params), t = await getT(l); if (!(await getFlags()).concierge) notFound(); return (<><PlainHead title={t("ai.title")} text={t("ai.pageText")} crumbs={<Crumbs l={l} items={[{ label: t("ai.title") }]} />} /><div className="wrap pb-28"><div data-builder className="max-w-3xl"><Concierge embedded /></div></div></>); }
