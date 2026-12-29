"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useDeferredValue, useMemo, useState } from "react";
import type { JourneyCard, PlaceCard } from "@/lib/cards";
import { filterJourneys } from "@/lib/filter";
import { Journey } from "./cards";
import { useI18n } from "./i18n";

export function JourneysBrowser({ journeys, places, tags }: { journeys: JourneyCard[]; places: PlaceCard[]; tags: { value: string; label: string }[] }) {
  const { t } = useI18n();
  const router = useRouter(), path = usePathname(), sp = useSearchParams();
  const [text, setText] = useState(sp.get("q") ?? "");
  const q = useDeferredValue(text);
  const f = { to: sp.get("to") ?? "", tag: sp.get("tag") ?? "", nights: sp.get("nights") ?? "", sort: sp.get("sort") ?? "" };
  const set = (k: string, v: string) => { const n = new URLSearchParams(sp); if (v) n.set(k, v); else n.delete(k); router.replace(`${path}${n.size ? `?${n}` : ""}`, { scroll: false }); };
  const list = useMemo(() => filterJourneys(journeys, { q, to: f.to, tag: f.tag, nights: f.nights, sort: f.sort }), [journeys, q, f.to, f.tag, f.nights, f.sort]);
  const any = q || f.to || f.tag || f.nights;
  const used = places.filter((p) => journeys.some((j) => j.dest.includes(p.slug)));
  return (
    <div>
      <div role="search" aria-label={t("j.filter")} className="grid grid-cols-2 gap-4 border-y border-line py-6 lg:grid-cols-5">
        <label className="field col-span-2 lg:col-span-1">{t("j.search")}<input type="search" className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder={t("j.searchHint")} /></label>
        <label className="field">{t("search.to")}<select className="input" value={f.to} onChange={(e) => set("to", e.target.value)}><option value="">{t("search.anywhere")}</option>{used.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}</select></label>
        <label className="field">{t("search.style")}<select className="input" value={f.tag} onChange={(e) => set("tag", e.target.value)}><option value="">{t("search.anyStyle")}</option>{tags.map((x) => <option key={x.value} value={x.value}>{x.label}</option>)}</select></label>
        <label className="field">{t("search.length")}<select className="input" value={f.nights} onChange={(e) => set("nights", e.target.value)}><option value="">{t("search.anyLength")}</option><option value="0-3">{t("search.n3")}</option><option value="4-6">{t("search.n6")}</option><option value="7-30">{t("search.n7")}</option></select></label>
        <label className="field">{t("j.sort")}<select className="input" value={f.sort} onChange={(e) => set("sort", e.target.value)}><option value="">{t("j.sortEditor")}</option><option value="short">{t("j.sortShort")}</option><option value="long">{t("j.sortLong")}</option></select></label>
      </div>
      <div className="mt-6 flex min-h-11 flex-wrap items-center gap-x-6"><p role="status">{t(list.length === 1 ? "j.count1" : "j.count", { n: list.length })}</p>{any && <button type="button" className="link min-h-11" onClick={() => { setText(""); router.replace(path, { scroll: false }); }}>{t("j.clear")}</button>}</div>
      {list.length ? (
        <div className="mt-6 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">{list.map((j) => <Journey key={j.slug} j={j} />)}</div>
      ) : (
        <div className="mt-6 max-w-xl bg-mist p-8"><h2 className="d3">{t("j.none")}</h2><p className="mt-2 text-soft">{t("j.noneText")}</p></div>
      )}
    </div>
  );
}
