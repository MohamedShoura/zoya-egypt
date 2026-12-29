"use client";
import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import type { Key } from "@/dict/ui";
import type { JourneyCard } from "@/lib/cards";
import { merge, rank } from "@/lib/recommend";
import type { Tag } from "@/lib/tags";
import { Journey } from "./cards";
import { useI18n } from "./i18n";
import { track } from "./track";

type A = { k: string; img: string; w: Partial<Record<Tag, number>> };
const Q: { k: string; a: A[] }[] = [
  { k: "wake", a: [{ k: "sea", img: "reef", w: { beach: 3, wellness: 1 } }, { k: "call", img: "cairo", w: { city: 3, culture: 2 } }, { k: "sand", img: "white-desert", w: { desert: 3, nature: 2 } }, { k: "river", img: "nile-cruise", w: { river: 3, culture: 1 } }] },
  { k: "noon", a: [{ k: "temple", img: "luxor", w: { culture: 3 } }, { k: "nothing", img: "maldives", w: { wellness: 3, luxury: 1 } }, { k: "climb", img: "dahab", w: { adventure: 3, nature: 1 } }, { k: "market", img: "cairo-lane", w: { city: 2, culture: 2 } }] },
  { k: "with", a: [{ k: "two", img: "santorini", w: { romance: 3 } }, { k: "kids", img: "hurghada", w: { family: 3 } }, { k: "mates", img: "siwa", w: { adventure: 2, desert: 1 } }, { k: "group", img: "conference", w: { business: 3, study: 2 } }] },
];
export function Mood({ journeys }: { journeys: JourneyCard[] }) {
  const { t, href } = useI18n();
  const [picks, setPicks] = useState<A[]>([]);
  const top = useRef<HTMLHeadingElement>(null);
  const step = picks.length;
  const choose = (a: A) => { const n = [...picks, a]; setPicks(n); if (n.length === Q.length) track("mood_complete"); requestAnimationFrame(() => { top.current?.focus({ preventScroll: true }); window.scrollTo({ top: 0 }); }); };
  if (step < Q.length) {
    const q = Q[step];
    return (
      <div>
        <p className="font-semibold text-green">{t("mood.step", { n: step + 1, m: Q.length })}</p>
        <h1 ref={top} tabIndex={-1} className="d2 mt-2 outline-none">{t(`mood.${q.k}` as Key)}</h1>
        <div className="mt-9 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-5">
          {q.a.map((a, n) => (
            <button key={a.k} type="button" onClick={() => choose(a)} className={`zoom group text-start ${n % 2 ? "lg:mt-14" : ""}`}>
              <span className="shot block aspect-[3/4]"><Image src={`/media/${a.img}.jpg`} alt="" fill sizes="(max-width: 1024px) 50vw, 22rem" quality={60} preload={step === 0 && n < 2} /></span>
              <span className="mt-3 block text-lg font-medium group-hover:text-green">{t(`mood.${a.k}` as Key)}</span>
            </button>
          ))}
        </div>
        {step > 0 && <button type="button" className="btn btn-line mt-10" onClick={() => setPicks(picks.slice(0, -1))}>{t("b.back")}</button>}
      </div>
    );
  }
  const found = rank(journeys, merge(picks.map((p) => p.w)), 3);
  return (
    <div>
      <h1 ref={top} tabIndex={-1} className="d2 outline-none">{t("mood.result")}</h1>
      <p className="lead mt-3">{t("mood.why", { x: picks.map((p) => t(`mood.${p.k}` as Key)).join(" + ") })}</p>
      <div className="mt-10 grid gap-x-8 gap-y-12 md:grid-cols-3">{found.map((j) => <Journey key={j.slug} j={j} />)}</div>
      <div className="mt-10 flex flex-wrap gap-3"><Link className="btn btn-primary" href={`${href("/plan")}?to=${found[0]?.dest.join(".") ?? ""}`}>{t("mood.build")}</Link><button type="button" className="btn btn-line" onClick={() => setPicks([])}>{t("mood.again")}</button></div>
    </div>
  );
}
