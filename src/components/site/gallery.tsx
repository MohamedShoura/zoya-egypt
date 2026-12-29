"use client";
import Image from "next/image";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useRef, useState } from "react";
import { useI18n } from "./i18n";
export function Gallery({ shots }: { shots: { src: string; alt: string }[] }) {
  const { t } = useI18n();
  const [i, setI] = useState(0);
  const d = useRef<HTMLDialogElement>(null);
  const go = (n: number) => setI((i + n + shots.length) % shots.length);
  return (
    <>
      <div className="rail !mx-0 !px-0">
        {shots.map((s, n) => <button key={s.src} type="button" aria-label={`${t("p.enlarge")}: ${s.alt}`} onClick={() => { setI(n); d.current?.showModal(); }} className={`zoom ${n % 3 === 1 ? "w-56" : "w-[min(80vw,30rem)]"}`}><span className="shot block h-72 sm:h-80"><Image src={s.src} alt="" fill sizes="30rem" quality={60} /></span></button>)}
      </div>
      <dialog ref={d} aria-label={t("p.gallery")} className="sheet on-dark m-0 h-dvh max-h-none w-screen max-w-none bg-night text-white" onKeyDown={(e) => { const r = document.documentElement.dir === "rtl" ? -1 : 1; if (e.key === "ArrowRight") go(r); if (e.key === "ArrowLeft") go(-r); }}>
        <div className="flex h-full flex-col"><div className="relative min-h-0 flex-1"><Image src={shots[i].src} alt={shots[i].alt} fill sizes="100vw" quality={75} className="object-contain" loading="lazy" /></div>
          <div className="flex items-center gap-3 p-4"><p className="me-auto" aria-live="polite">{shots[i].alt}</p>{shots.length > 1 && <><button type="button" className="icon-btn hover:bg-white/15" aria-label={t("p.prev")} onClick={() => go(-1)}><ChevronLeft className="size-6 rtl:-scale-x-100" aria-hidden /></button><button type="button" className="icon-btn hover:bg-white/15" aria-label={t("p.next")} onClick={() => go(1)}><ChevronRight className="size-6 rtl:-scale-x-100" aria-hidden /></button></>}<button type="button" className="icon-btn hover:bg-white/15" aria-label={t("close")} onClick={() => d.current?.close()}><X className="size-6" aria-hidden /></button></div></div>
      </dialog>
    </>
  );
}
