"use client";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { Check, Heart, Scale, X } from "lucide-react";
import { syncFavorites } from "@/app/(site)/actions";
import { useI18n } from "./i18n";
import { track } from "./track";

/** Saved items ("journey:slug") and the comparison tray. Kept in the browser; saved items also follow a signed-in account. */
type S = { ready: boolean; saved: string[]; compare: string[]; toggleSaved: (k: string) => void; toggleCompare: (slug: string) => void; clearCompare: () => void; adopt: (slugs: string[]) => void };
const C = createContext<S | null>(null);
export const useShelf = () => useContext(C)!;
const read = (k: string): string[] => {
  try {
    const v = JSON.parse(localStorage.getItem(k) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
};
const write = (k: string, v: string[]) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {}
};
export const MAX_COMPARE = 4;

export function Shelf({ children, account }: { children: ReactNode; account: string[] | null }) {
  const [ready, setReady] = useState(false);
  const [saved, setSaved] = useState<string[]>([]);
  const [compare, setCompare] = useState<string[]>([]);
  useEffect(() => {
    const local = read("zoya_saved");
    const all = [...new Set([...(account ?? []), ...local])];
    // Browser storage exists only after hydration, so this first read has to happen in an effect.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSaved(all);
    setCompare(read("zoya_compare").slice(0, MAX_COMPARE));
    setReady(true);
    if (account && all.length !== account.length) void syncFavorites(all);
  }, [account]);
  const toggleSaved = useCallback((k: string) => {
    const now = read("zoya_saved");
    const base = saved.length ? saved : now;
    const next = base.includes(k) ? base.filter((x) => x !== k) : [...base, k];
    if (next.length > base.length) track("favorite_add", k);
    write("zoya_saved", next);
    setSaved(next);
    if (account) void syncFavorites(next);
  }, [account, saved]);
  const toggleCompare = useCallback((s: string) => {
    const next = compare.includes(s) ? compare.filter((x) => x !== s) : [...compare, s].slice(0, MAX_COMPARE);
    write("zoya_compare", next);
    setCompare(next);
  }, [compare]);
  const clearCompare = useCallback(() => { write("zoya_compare", []); setCompare([]); }, []);
  const adopt = useCallback((v: string[]) => { const n = v.slice(0, MAX_COMPARE); write("zoya_compare", n); setCompare(n); }, []);
  return <C.Provider value={{ ready, saved, compare, toggleSaved, toggleCompare, clearCompare, adopt }}>{children}</C.Provider>;
}

export function SaveButton({ id, name, label = false, className = "" }: { id: string; name: string; label?: boolean; className?: string }) {
  const { t } = useI18n();
  const { saved, toggleSaved } = useShelf();
  const on = saved.includes(id);
  return (
    <button type="button" aria-pressed={on} aria-label={label ? undefined : t(on ? "shelf.unsaveX" : "shelf.saveX", { x: name })} onClick={() => toggleSaved(id)} className={label ? `inline-flex min-h-11 items-center gap-2 font-semibold ${className}` : `icon-btn bg-white text-ink hover:bg-mint ${className}`}>
      <Heart className="size-5" fill={on ? "var(--color-green)" : "none"} stroke={on ? "var(--color-green)" : "currentColor"} aria-hidden />
      {label && t(on ? "shelf.saved" : "shelf.save")}
    </button>
  );
}
export function CompareButton({ slug, name, className = "" }: { slug: string; name: string; className?: string }) {
  const { t } = useI18n();
  const { compare, toggleCompare } = useShelf();
  const on = compare.includes(slug);
  const full = !on && compare.length >= MAX_COMPARE;
  return (
    <button type="button" aria-pressed={on} disabled={full} onClick={() => toggleCompare(slug)} className={`inline-flex min-h-11 items-center gap-2 font-semibold hover:text-green ${on ? "text-green" : ""} ${className}`}>
      {on ? <Check className="size-5" aria-hidden /> : <Scale className="size-5" aria-hidden />}
      {full ? t("compare.full") : t(on ? "compare.added" : "compare.add")}
      <span className="sr-only">: {name}</span>
    </button>
  );
}
export function CompareTray() {
  const { t, href } = useI18n();
  const { compare, clearCompare } = useShelf();
  if (!compare.length) return null;
  return (
    <div data-bar className="on-dark no-print fixed inset-x-0 bottom-[4.25rem] z-30 bg-night text-white lg:bottom-0" role="region" aria-label={t("compare.title")}>
      <div className="wrap flex min-h-16 items-center gap-4 py-2 lg:pe-24">
        <p className="me-auto font-medium" aria-live="polite">{compare.length === 1 ? t("compare.one") : t("compare.count", { n: compare.length })}</p>
        <button type="button" onClick={clearCompare} className="icon-btn hover:bg-white/15" aria-label={t("compare.clear")}><X className="size-5" aria-hidden /></button>
        {compare.length > 1 && <Link href={`${href("/compare")}?j=${compare.join(",")}`} className="btn btn-white">{t("compare.open")}</Link>}
      </div>
    </div>
  );
}
