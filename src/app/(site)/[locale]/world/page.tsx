import type { Metadata } from "next";
import { Region } from "@/components/site/region";
import { getT, localeOf } from "@/lib/i18n";
import { meta } from "@/lib/seo";
type P = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { const l = await localeOf(params), t = await getT(l); return meta(l, "/world", t("world.title"), t("world.text"), { image: "/media/santorini.jpg" }); }
export default async function World({ params }: P) { return <Region l={await localeOf(params)} region="world" />; }
