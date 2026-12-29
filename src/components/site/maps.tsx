"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { EGYPT, WORLD } from "@/generated/geo";
import type { PlaceCard } from "@/lib/cards";
import { useI18n } from "./i18n";
import { SaveButton } from "./shelf";

const eg = EGYPT as unknown as { w: number; h: number; land: string; near: string; nile: string; lake: string; points: Record<string, [number, number]> };
const wo = WORLD as unknown as { w: number; h: number; cairo: [number, number]; dots: string; routes: Record<string, { xy: [number, number]; arc: string }> };
/** Label side per place, so names never collide on the crowded coast and river. */
const SIDE: Record<string, "s" | "e" | "t" | "b"> = { cairo: "e", giza: "s", "el-gouna": "s", hurghada: "s", "marsa-alam": "s", alexandria: "t", "north-coast": "b", siwa: "b", dahab: "e", "sharm-el-sheikh": "e", luxor: "s", aswan: "s", "white-desert": "s" };

export function EgyptMap({ places, counts }: { places: PlaceCard[]; counts: Record<string, number> }) {
  const { t, href } = useI18n();
  const list = places.filter((p) => eg.points[p.slug]);
  const [on, setOn] = useState(list[0]?.slug);
  const p = list.find((x) => x.slug === on) ?? list[0];
  if (!p) return null;
  return (
    <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
      <div dir="ltr">
        <svg viewBox={`-30 0 ${eg.w + 60} ${eg.h}`} className="h-auto w-full" role="group" aria-label={t("map.egypt")}>
          <path d={eg.near} fill="#edf3f0" />
          <path d={eg.land} fill="#d3e6dd" stroke="#167052" strokeWidth="1.2" />
          <path d={eg.lake} fill="#163f70" /><path d={eg.nile} fill="none" stroke="#163f70" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          {list.map((x) => {
            const [cx, cy] = eg.points[x.slug], side = SIDE[x.slug] ?? "e", sel = x.slug === p.slug;
            const tx = side === "e" ? cx + 16 : side === "s" ? cx - 16 : cx, ty = side === "t" ? cy - 18 : side === "b" ? cy + 32 : cy + 7;
            return (
              <g key={x.slug} role="button" tabIndex={0} aria-pressed={sel} aria-label={x.name} className="cursor-pointer outline-none [&:focus-visible_circle:first-of-type]:stroke-[#0b2436] [&:focus-visible_circle:first-of-type]:stroke-[3]" onClick={() => setOn(x.slug)} onMouseEnter={() => setOn(x.slug)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setOn(x.slug); } }}>
                <circle cx={cx} cy={cy} r={22} fill="transparent" />
                {sel ? <path transform={`translate(${cx - 14} ${cy - 14}) scale(.7)`} d="M20 0c1.4 12 6.6 18.600 20 20-13.400 1.400-18.600 8-20 20-1.400-12-6.600-18.600-20-20C13.400 18.600 18.600 12 20 0Z" fill="#0f5540" /> : <circle cx={cx} cy={cy} r={6} fill="#167052" stroke="#fff" strokeWidth="2" />}
                <text x={tx} y={ty} textAnchor={side === "e" ? "start" : side === "s" ? "end" : "middle"} fontSize="21" fontWeight={sel ? 700 : 500} fill="#10231d" stroke="#fff" strokeWidth="4" strokeOpacity=".85" paintOrder="stroke" className="hidden sm:block">{x.name}</text>
              </g>
            );
          })}
        </svg>
      </div>
      <div>
        <div aria-live="polite">
          <div className="arch ring shot mx-auto aspect-[4/5] max-w-[26rem] lg:mx-0"><Image key={p.slug} src={p.image} alt={p.alt} fill sizes="26rem" quality={60} /></div>
          <h3 className="d3 mt-7">{p.name}</h3>
          <p className="mt-1 text-soft">{p.tagline}</p>
          <p className="mt-3">{t("place.stay")}: <strong className="font-semibold">{p.stay}</strong>{counts[p.slug] > 0 && <> · {t(counts[p.slug] === 1 ? "map.journey" : "map.journeys", { n: counts[p.slug] })}</>}</p>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2">
          <Link href={href(`/destinations/${p.slug}`)} className="btn btn-primary">{t("map.visit", { x: p.name })}</Link>
          <SaveButton id={`destination:${p.slug}`} name={p.name} label />
        </div>
        <label className="field mt-6 max-w-[26rem] sm:hidden">{t("map.choose")}<select className="input" value={p.slug} onChange={(e) => setOn(e.target.value)}>{list.map((x) => <option key={x.slug} value={x.slug}>{x.name}</option>)}</select></label>
      </div>
    </div>
  );
}

export function WorldMap({ places }: { places: PlaceCard[] }) {
  const { t, href } = useI18n();
  const list = places.filter((p) => wo.routes[p.slug]);
  const [on, setOn] = useState(list[0]?.slug);
  const p = list.find((x) => x.slug === on) ?? list[0];
  if (!p) return null;
  return (
    <div className="grid gap-10 lg:grid-cols-[1.75fr_1fr] lg:items-center lg:gap-14">
      <div dir="ltr" className="-mx-[clamp(1.25rem,4.5vw,4rem)] overflow-hidden lg:mx-0">
        <svg viewBox="330 60 780 480" className="h-auto w-full" aria-hidden="true">
          <path d={wo.dots} stroke="#7fa3b8" strokeOpacity=".5" strokeWidth="4.2" strokeLinecap="round" fill="none" />
          {list.map((x) => {
            const r = wo.routes[x.slug], sel = x.slug === p.slug;
            return (
              <g key={x.slug} onMouseEnter={() => setOn(x.slug)} onClick={() => setOn(x.slug)} className="cursor-pointer">
                <path key={sel ? "on" : "off"} d={r.arc} fill="none" pathLength={sel ? 1 : undefined} className={sel ? "comet-draw" : ""} stroke={sel ? "#fff" : "#4fc79b"} strokeOpacity={sel ? 1 : 0.45} strokeWidth={sel ? 2.4 : 1.1} />
                <circle cx={r.xy[0]} cy={r.xy[1]} r="16" fill="transparent" />
                {sel ? <path transform={`translate(${r.xy[0] - 12} ${r.xy[1] - 12}) scale(.6)`} d="M20 0c1.400 12 6.600 18.600 20 20-13.400 1.400-18.600 8-20 20-1.400-12-6.600-18.600-20-20C13.400 18.600 18.600 12 20 0Z" fill="#fff" /> : <circle cx={r.xy[0]} cy={r.xy[1]} r="4.5" fill="#4fc79b" />}
              </g>
            );
          })}
          <circle cx={wo.cairo[0]} cy={wo.cairo[1]} r="6" fill="#fff" /><circle cx={wo.cairo[0]} cy={wo.cairo[1]} r="12" fill="none" stroke="#fff" />
        </svg>
      </div>
      <div>
        <div aria-live="polite" className="flex items-center gap-6 lg:block">
          <div className="shot aspect-square w-32 shrink-0 rounded-full sm:w-44 lg:w-64"><Image key={p.slug} src={p.image} alt={p.alt} fill sizes="16rem" quality={60} /></div>
          <div className="lg:mt-6"><h3 className="d3">{p.name}</h3><p className="mt-1 text-[#d5e4ea]">{p.tagline}</p><Link href={href(`/destinations/${p.slug}`)} className="link mt-2 inline-flex min-h-11 items-center">{t("map.visit", { x: p.name })}</Link></div>
        </div>
      </div>
      <div role="group" aria-label={t("map.world")} className="flex flex-wrap gap-2 lg:col-span-2">
        {list.map((x) => <button key={x.slug} type="button" aria-pressed={x.slug === p.slug} onClick={() => setOn(x.slug)} className="min-h-11 rounded-full border border-white/45 px-5 font-medium transition-colors hover:border-white aria-pressed:bg-white aria-pressed:text-night">{x.name}</button>)}
      </div>
    </div>
  );
}
