"use client";
import Image from "next/image";
import Link from "next/link";
import type { JourneyCard, PlaceCard } from "@/lib/cards";
import { fmtMoney } from "@/lib/locales";
import { useI18n } from "./i18n";
import { CompareButton, SaveButton } from "./shelf";

export function usePriceText() {
  const { t, locale } = useI18n();
  return (j: { price: number | null; currency: string }) => (j.price ? t("price.from", { x: fmtMoney(j.price, j.currency, locale) }) : t("price.request"));
}
export function useDuration() {
  const { t } = useI18n();
  return (j: { days: number; nights: number }) => t(j.nights === 1 ? "duration.one" : "duration", { d: j.days, n: j.nights });
}
/** Standard journey card for lists. */
export function Journey({ j, level = 2 }: { j: JourneyCard; level?: 2 | 3 }) {
  const { href, locale } = useI18n();
  const price = usePriceText(), duration = useDuration();
  const H = `h${level}` as "h2" | "h3";
  return (
    <article className="flex h-full flex-col">
      <div className="relative">
        <Link href={href(`/journeys/${j.slug}`)} className="zoom block" tabIndex={-1} aria-hidden="true">
          <div className="shot aspect-[4/3]"><Image src={j.image} alt="" fill sizes="(max-width: 640px) 100vw, (max-width: 1100px) 50vw, 30rem" quality={60} /></div>
        </Link>
        <SaveButton id={`journey:${j.slug}`} name={j.title} className="absolute end-3 top-3" />
      </div>
      <p className="mt-4 text-soft">{duration(j)}{j.places.length > 0 && <> · {j.places.slice(0, 3).join(locale === "ar" ? "، " : ", ")}</>}</p>
      <H className="d3 mt-1"><Link href={href(`/journeys/${j.slug}`)} className="hover:text-green">{j.title}</Link></H>
      <p className="mt-2 text-soft">{j.summary}</p>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-x-4 pt-3">
        <p className="font-semibold">{price(j)}</p>
        <CompareButton slug={j.slug} name={j.title} />
      </div>
    </article>
  );
}
export function Place({ p, tall = false, sizes = "(max-width: 640px) 80vw, 26rem" }: { p: PlaceCard; tall?: boolean; sizes?: string }) {
  const { href } = useI18n();
  return (
    <article className="relative">
      <Link href={href(`/destinations/${p.slug}`)} className="zoom block">
        <div className={`shot ${tall ? "aspect-[3/4]" : "aspect-[5/4]"}`}><Image src={p.image} alt={p.alt} fill sizes={sizes} quality={60} /></div>
        <h3 className="d3 mt-4">{p.name}</h3>
        <p className="mt-1 text-soft">{p.tagline}</p>
      </Link>
      <SaveButton id={`destination:${p.slug}`} name={p.name} className="absolute end-3 top-3" />
    </article>
  );
}
