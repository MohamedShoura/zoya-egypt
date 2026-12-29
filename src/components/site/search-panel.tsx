"use client";
import { useRouter } from "next/navigation";
import { useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import type { Tag } from "@/lib/tags";
import { useI18n } from "./i18n";

const TABS = ["packages", "hotels", "flights", "experiences", "transport", "custom"] as const;
type Tab = (typeof TABS)[number];
type Opt = { value: string; label: string };
const today = () => new Date().toISOString().slice(0, 10);

/** Packages and experiences search the published catalogue. The rest starts a request, because no live supplier is connected. */
export function SearchPanel({ places, tags }: { places: { egypt: Opt[]; world: Opt[] }; tags: { value: Tag; label: string }[] }) {
  const { t, href } = useI18n();
  const router = useRouter();
  const id = useId();
  const [tab, setTab] = useState<Tab>("packages");
  const [children, setChildren] = useState(0);
  const [start, setStart] = useState("");
  const list = useRef<HTMLDivElement>(null);
  const instant = tab === "packages" || tab === "experiences";
  const keys = (e: KeyboardEvent) => {
    const rtl = document.documentElement.dir === "rtl";
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const n = (TABS.indexOf(tab) + (rtl ? -d : d) + TABS.length) % TABS.length;
    setTab(TABS[n]);
    list.current?.querySelectorAll<HTMLButtonElement>("[role=tab]")[n]?.focus();
  };
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const q = new URLSearchParams();
    const ages = f.getAll("age").filter(Boolean).join("-");
    f.forEach((v, k) => { if (k !== "age" && v && String(v) !== "0") q.set(k, String(v)); });
    if (ages) q.set("ages", ages);
    if (instant) {
      const j = new URLSearchParams();
      if (q.get("to")) j.set("to", q.get("to")!);
      if (q.get("tag")) j.set("tag", q.get("tag")!);
      if (q.get("nights")) j.set("nights", q.get("nights")!);
      router.push(`${href("/journeys")}?${j}`);
    } else {
      q.set("service", tab);
      router.push(`${href("/plan")}?${q}`);
    }
  };
  const Dest = (
    <label className="field">{t("search.to")}
      <select name="to" className="input" defaultValue=""><option value="">{t("search.anywhere")}</option>
        <optgroup label={t("nav.egypt")}>{places.egypt.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}</optgroup>
        <optgroup label={t("nav.world")}>{places.world.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}</optgroup>
      </select>
    </label>
  );
  return (
    <section aria-label={t("search.title")} className="wrap relative z-10 -mt-20 lg:-mt-28">
      <div className="border border-line bg-white shadow-[0_30px_60px_-36px_rgb(11_36_54/.5)]">
        <div ref={list} role="tablist" aria-label={t("search.title")} onKeyDown={keys} className="flex overflow-x-auto border-b border-line [scrollbar-width:none]">
          {TABS.map((k) => (
            <button key={k} type="button" role="tab" id={`${id}-${k}`} aria-controls={`${id}-p`} aria-selected={tab === k} tabIndex={tab === k ? 0 : -1} onClick={() => setTab(k)} className="-mb-px min-h-14 shrink-0 border-b-[3px] border-transparent px-5 font-semibold text-soft hover:text-ink aria-selected:border-green aria-selected:text-green sm:px-6">{t(`search.${k}`)}</button>
          ))}
        </div>
        <form id={`${id}-p`} role="tabpanel" aria-labelledby={`${id}-${tab}`} onSubmit={submit} className="p-5 sm:p-7">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {!instant && <label className="field">{t(tab === "transport" ? "search.pickup" : "search.from")}<input name="from" className="input" maxLength={80} placeholder={t("search.fromEg")} /></label>}
            {Dest}
            {instant ? (
              <>
                <label className="field">{t("search.style")}<select name="tag" className="input" defaultValue=""><option value="">{t("search.anyStyle")}</option>{tags.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}</select></label>
                <label className="field">{t("search.length")}<select name="nights" className="input" defaultValue=""><option value="">{t("search.anyLength")}</option><option value="0-3">{t("search.n3")}</option><option value="4-6">{t("search.n6")}</option><option value="7-30">{t("search.n7")}</option></select></label>
              </>
            ) : (
              <>
                <label className="field">{t(tab === "hotels" ? "search.checkin" : "search.depart")}<input type="date" name="start" min={today()} className="input" value={start} onChange={(e) => setStart(e.target.value)} suppressHydrationWarning /></label>
                {tab !== "transport" && <label className="field">{t(tab === "hotels" ? "search.checkout" : "search.return")}<input type="date" name="end" min={start || today()} className="input" suppressHydrationWarning /></label>}
                <label className="field">{t("search.adults")}<input type="number" name="adults" min={1} max={500} defaultValue={2} className="input" /></label>
                <label className="field">{t("search.children")}<input type="number" name="children" min={0} max={12} value={children} onChange={(e) => setChildren(Math.min(12, Math.max(0, +e.target.value || 0)))} className="input" /></label>
                {(tab === "hotels" || tab === "custom") && <label className="field">{t("search.rooms")}<input type="number" name="rooms" min={1} max={200} defaultValue={1} className="input" /></label>}
                <label className="field">{t("search.budget")}<select name="budget" className="input" defaultValue=""><option value="">{t("budget.unsure")}</option><option value="value">{t("budget.value")}</option><option value="comfort">{t("budget.comfort")}</option><option value="premium">{t("budget.premium")}</option></select></label>
                {Array.from({ length: children }, (_, n) => <label key={n} className="field">{t("search.age", { n: n + 1 })}<select name="age" className="input" defaultValue="">{["", ...Array.from({ length: 18 }, (_, a) => String(a))].map((a) => <option key={a} value={a}>{a === "" ? t("search.choose") : a === "0" ? t("search.infant") : a}</option>)}</select></label>)}
              </>
            )}
            <div className={`flex items-end ${instant ? "" : "sm:col-span-2 lg:col-span-1"}`}><button className="btn btn-primary w-full">{t(instant ? "search.go" : "search.quote")}</button></div>
          </div>
          <p className="mt-4 text-soft">{t(instant ? "search.noteInstant" : "search.noteQuote")}</p>
        </form>
      </div>
    </section>
  );
}
