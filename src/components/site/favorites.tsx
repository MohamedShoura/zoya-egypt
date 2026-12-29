"use client";
import Link from "next/link";
import type { JourneyCard, PlaceCard } from "@/lib/cards";
import { Journey, Place } from "./cards";
import { useI18n } from "./i18n";
import { useShelf } from "./shelf";
import { WhatsApp } from "./whatsapp";
export function Favorites({ journeys, places, signedIn }: { journeys: JourneyCard[]; places: PlaceCard[]; signedIn: boolean }) {
  const { t, href } = useI18n();
  const { saved, ready } = useShelf();
  if (!ready) return <p role="status">{t("loading")}</p>;
  const js = journeys.filter((j) => saved.includes(`journey:${j.slug}`)), ps = places.filter((p) => saved.includes(`destination:${p.slug}`));
  if (!js.length && !ps.length) return <div className="max-w-xl"><p className="lead">{t("fav.empty")}</p><div className="mt-7 flex flex-wrap gap-3"><Link className="btn btn-primary" href={href("/journeys")}>{t("compare.browse")}</Link><Link className="btn btn-line" href={href("/mood")}>{t("mood.start")}</Link></div></div>;
  return (
    <div>
      {!signedIn && <p className="mb-8 text-soft">{t("fav.local")} <Link href={href("/account")} className="link">{t("fav.signin")}</Link></p>}
      {js.length > 0 && <section><h2 className="d3">{t("nav.journeys")}</h2><div className="mt-6 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">{js.map((j) => <Journey key={j.slug} j={j} level={3} />)}</div></section>}
      {ps.length > 0 && <section className="mt-16"><h2 className="d3">{t("dest.title")}</h2><div className="mt-6 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">{ps.map((p) => <Place key={p.slug} p={p} />)}</div></section>}
      <div className="mt-14 flex flex-wrap gap-3"><Link className="btn btn-primary" href={`${href("/plan")}?to=${[...new Set([...ps.map((p) => p.slug), ...js.flatMap((j) => j.dest)])].slice(0, 6).join(".")}`}>{t("fav.build")}</Link><WhatsApp lines={[{ label: t("wa.saved"), value: [...js.map((j) => j.title), ...ps.map((p) => p.name)].join(", ") }]} /></div>
    </div>
  );
}
