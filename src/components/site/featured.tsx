"use client";
import Image from "next/image";
import Link from "next/link";
import type { JourneyCard } from "@/lib/cards";
import { useDuration, usePriceText } from "./cards";
import { useI18n } from "./i18n";
import { CompareButton, SaveButton } from "./shelf";
/** Editorial spread: sizes and offsets differ on purpose, so this never reads as a product grid. */
const SHAPE = ["lg:col-span-7 aspect-[16/11]", "lg:col-span-5 lg:mt-40 aspect-[4/5]", "lg:col-span-5 aspect-[4/5]", "lg:col-span-7 lg:mt-28 aspect-[16/11]"];
export function FeaturedJourneys({ journeys, title, text, all }: { journeys: JourneyCard[]; title: string; text: string; all: string }) {
  const { t, href, locale } = useI18n();
  const price = usePriceText(), duration = useDuration();
  return (
    <>
      <div className="max-w-3xl"><h2 className="d2">{title}</h2><p className="lead mt-4">{text}</p></div>
      <div className="mt-14 grid gap-x-10 gap-y-16 lg:grid-cols-12 lg:gap-x-16 lg:gap-y-20">
        {journeys.map((j, i) => {
          const [col, mt, ...rest] = [SHAPE[i % 4].split(" ")[0], SHAPE[i % 4].match(/lg:mt-\d+/)?.[0] ?? "", SHAPE[i % 4].split(" ").at(-1)];
          return (
            <article key={j.slug} className={`${col} ${mt} rise`}>
              <div className="relative"><Link href={href(`/journeys/${j.slug}`)} tabIndex={-1} aria-hidden="true" className="zoom block"><div className={`shot ${rest[0]}`}><Image src={j.image} alt="" fill sizes="(max-width: 1024px) 100vw, 48rem" quality={60} /></div></Link><SaveButton id={`journey:${j.slug}`} name={j.title} className="absolute end-4 top-4" /></div>
              <div className="mt-6 grid gap-x-8 gap-y-3 sm:grid-cols-[1fr_auto]">
                <div><h3 className="d2 !text-[clamp(1.9rem,3vw,2.9rem)]"><Link href={href(`/journeys/${j.slug}`)} className="hover:text-green">{j.title}</Link></h3><p className="mt-2 max-w-[42ch] text-soft">{j.summary}</p></div>
                <div className="sm:text-end"><p className="font-semibold">{duration(j)}</p><p className="text-soft">{j.places.slice(0, 4).join(locale === "ar" ? "، " : ", ")}</p></div>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-x-7 gap-y-1"><span className="font-semibold">{price(j)}</span><Link href={`${href(`/journeys/${j.slug}`)}#quote`} className="link inline-flex min-h-11 items-center">{t("cta.quote")}<span className="sr-only">: {j.title}</span></Link><CompareButton slug={j.slug} name={j.title} /></div>
            </article>
          );
        })}
      </div>
      <Link href={href("/journeys")} className="btn btn-line mt-16">{all}</Link>
    </>
  );
}
