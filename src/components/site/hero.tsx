"use client";
import Image from "next/image";
import Link from "next/link";
import { Pause, Play } from "lucide-react";
import { useEffect, useState } from "react";
import { useI18n } from "./i18n";
import { Comet } from "./marks";

export type Scene = { key: string; label: string; image: string; alt: string; href: string; line: string };
/** One question, four possible answers. Scenes change slowly, stop on request and never move for reduced-motion visitors. */
export function Hero({ title, text, scenes }: { title: string; text: string; scenes: Scene[] }) {
  const { t, href } = useI18n();
  const [i, setI] = useState(0);
  const [seen, setSeen] = useState<number[]>([0]);
  const [auto, setAuto] = useState(false);
  const go = (n: number) => { setSeen((s) => (s.includes(n) ? s : [...s, n])); setI(n); };
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setTimeout(() => setAuto(true), 3000);
    return () => clearTimeout(id);
  }, []);
  useEffect(() => {
    if (!auto) return;
    const id = setTimeout(() => go((i + 1) % scenes.length), 7000);
    return () => clearTimeout(id);
  }, [auto, i, scenes.length]);
  return (
    <section data-hero className="on-dark relative isolate flex min-h-[max(40rem,100svh)] flex-col justify-end overflow-hidden bg-night text-white">
      {scenes.map((s, n) => (seen.includes(n) || n === (i + 1) % scenes.length) && (
        <div key={s.key} aria-hidden={n !== i} className="absolute inset-0 -z-10 transition-opacity duration-[1400ms]" style={{ opacity: n === i ? 1 : 0 }}>
          <Image src={s.image} alt={n === i ? s.alt : ""} fill sizes="100vw" preload={n === 0} fetchPriority={n === 0 ? "high" : "low"} loading={n === 0 ? undefined : "lazy"} quality={60} className={`object-cover ${n === 0 ? "drift" : ""}`} />
        </div>
      ))}
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,rgb(6_22_34/.82)_0%,rgb(6_22_34/.38)_46%,rgb(6_22_34/.12)_72%,rgb(6_22_34/.5)_100%)]" aria-hidden />
      <Comet className="pointer-events-none absolute end-[4%] top-[24%] -z-10 hidden w-[38rem] text-white/85 lg:block" />
      <div className="wrap pb-28 pt-32 lg:pb-44">
        <h1 className="d1 max-w-[10em]">{title}</h1>
        <div className="mt-7 flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="max-w-[30em] text-[1.15rem] leading-relaxed sm:text-[1.3rem]">{text}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={href("/plan")} className="btn btn-primary px-8">{t("cta.planMy")}</Link>
              <Link href={href("/destinations")} className="btn btn-line">{t("cta.explore")}</Link>
            </div>
          </div>
          <div className="flex items-center gap-2 lg:mb-1">
            <ul className="flex flex-wrap gap-x-5" aria-label={t("hero.scenes")}>
              {scenes.map((s, n) => (
                <li key={s.key}><button type="button" aria-pressed={n === i} onClick={() => { setAuto(false); go(n); }} className="min-h-11 border-b-2 border-transparent font-medium opacity-80 transition-opacity hover:opacity-100 aria-pressed:border-white aria-pressed:opacity-100">{s.label}</button></li>
              ))}
            </ul>
            <button type="button" className="icon-btn hover:bg-white/15" aria-label={t(auto ? "hero.pause" : "hero.play")} onClick={() => setAuto((a) => !a)}>{auto ? <Pause className="size-4" aria-hidden /> : <Play className="size-4" aria-hidden />}</button>
          </div>
        </div>
        <p className="mt-4 max-lg:pb-16 lg:text-end"><Link href={scenes[i].href} className="link">{scenes[i].line}</Link></p>
      </div>
    </section>
  );
}
