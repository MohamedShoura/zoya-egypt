import type { Metadata } from "next";
import { Region } from "@/components/site/region";
import { getT, localeOf } from "@/lib/i18n";
import { meta } from "@/lib/seo";
type P = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { const l = await localeOf(params), t = await getT(l); return meta(l, "/egypt", t("egypt.title"), t("egypt.text"), { image: "/media/aswan.jpg" }); }
export default async function Egypt({ params }: P) { return <Region l={await localeOf(params)} region="egypt" />; }
