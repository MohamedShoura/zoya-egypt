import type { Metadata } from "next";
import { Mood } from "@/components/site/mood";
import { getJourneys } from "@/lib/cards";
import { getT, localeOf } from "@/lib/i18n";
import { meta } from "@/lib/seo";
type P = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { const l = await localeOf(params), t = await getT(l); return meta(l, "/mood", t("mood.start"), t("menu.moodNote")); }
export default async function Page({ params }: P) { const l = await localeOf(params); return <div className="wrap min-h-[80svh] py-12 pb-28"><Mood journeys={await getJourneys(l)} /></div>; }
