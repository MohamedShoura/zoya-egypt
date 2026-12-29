"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import type { JourneyCard } from "@/lib/cards";
import { rank } from "@/lib/recommend";
import { useDuration } from "./cards";
import { useI18n } from "./i18n";

const TYPES = [
  { key: "explorer", w: { culture: 3, river: 2, city: 1 }, img: "/media/luxor.jpg" },
  { key: "luxury", w: { luxury: 3, wellness: 2, river: 1 }, img: "/media/maldives.jpg" },
  { key: "family", w: { family: 3, beach: 2, culture: 1 }, img: "/media/hurghada.jpg" },
  { key: "adventurer", w: { adventure: 3, desert: 2, nature: 2 }, img: "/media/white-desert.jpg" },
  { key: "business", w: { business: 4, study: 1 }, img: "/media/conference.jpg" },
  { key: "romantic", w: { romance: 3, luxury: 1, beach: 1 }, img: "/media/santorini.jpg" },
] as const;

export function Traveller({ journeys }: { journeys: JourneyCard[] }) {
  const { t, href } = useI18n();
  const duration = useDuration();
  const [on, setOn] = useState<(typeof TYPES)[number]["key"]>("explorer");
  const type = TYPES.find((x) => x.key === on)!;
  const found = rank(journeys, type.w, 3);
  return (
    <div>
      <div role="group" aria-label={t("trav.title")} className="grid grid-cols-3 items-end gap-x-3 gap-y-6 sm:gap-x-5 lg:grid-cols-6">
        {TYPES.map((x) => (
          <button key={x.key} type="button" aria-pressed={on === x.key} onClick={() => setOn(x.key)} className="group text-center">
            <span className={`arch shot mx-auto block w-full transition-[height] duration-700 ease-out ${on === x.key ? "h-44 outline-2 outline-offset-4 outline-green sm:h-64 lg:h-72" : "h-36 sm:h-52 lg:h-56"}`}><Image src={x.img} alt="" fill sizes="(max-width: 640px) 33vw, 14rem" quality={60} /></span>
            <span className={`mt-4 block leading-snug ${on === x.key ? "font-semibold text-green" : "font-medium group-hover:text-green"}`}>{t(`trav.${x.key}`)}</span>
          </button>
        ))}
      </div>
      <div aria-live="polite" className="mt-12 border-t border-line">
        {found.map((j) => (
          <Link key={j.slug} href={href(`/journeys/${j.slug}`)} className="group grid gap-x-8 gap-y-1 border-b border-line py-6 md:grid-cols-[1.1fr_1.4fr_auto] md:items-baseline">
            <span className="d3 group-hover:text-green">{j.title}</span><span className="text-soft">{j.summary}</span><span className="font-medium">{duration(j)}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
