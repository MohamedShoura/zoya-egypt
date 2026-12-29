"use client";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { Key } from "@/dict/ui";
import type { JourneyCard } from "@/lib/cards";
import { useDuration, usePriceText } from "./cards";
import { useI18n } from "./i18n";
import { MAX_COMPARE, useShelf } from "./shelf";
import { track } from "./track";
import { WhatsApp } from "./whatsapp";

export type CompareRow = JourneyCard & { rows: Record<string, string> };
export const COMPARE_KEYS = ["hotels", "rooms", "meals", "flights", "tours", "transfers", "cancellation", "included", "excluded", "options"] as const;
export function Compare({ all }: { all: CompareRow[] }) {
  const { t, href } = useI18n();
  const { compare, toggleCompare, adopt, ready } = useShelf();
  const url = useSearchParams().get("j");
  const [mine, setMine] = useState(false);
  const [diff, setDiff] = useState(false);
  const price = usePriceText(), duration = useDuration();
  // A shared link shows the sender's list until the visitor changes it.
  const slugs = (url && !mine ? url.split(",") : compare).slice(0, MAX_COMPARE);
  const list = slugs.flatMap((s) => all.find((j) => j.slug === s) ?? []);
  const key = list.map((j) => j.slug).join(",");
  useEffect(() => { if (key.includes(",")) track("package_compare", key); }, [key]);
  const change = (slug: string) => {
    if (url && !mine) { adopt(slugs.includes(slug) ? slugs.filter((x) => x !== slug) : [...slugs, slug]); setMine(true); return; }
    toggleCompare(slug);
  };
  const free = all.filter((j) => !slugs.includes(j.slug));
  const Add = free.length > 0 && list.length < MAX_COMPARE && (
    <label className="field max-w-sm">{t("compare.pick")}<select className="input" value="" onChange={(e) => e.target.value && change(e.target.value)}><option value="">{t("search.choose")}</option>{free.map((j) => <option key={j.slug} value={j.slug}>{j.title}</option>)}</select></label>
  );
  if (!list.length) return <div className="max-w-xl"><p className="lead">{ready ? t("compare.empty") : t("loading")}</p><div className="mt-6">{Add}</div><Link href={href("/journeys")} className="btn btn-primary mt-6">{t("compare.browse")}</Link></div>;
  const rows: [string, string[]][] = [[t("compare.price"), list.map(price)], [t("compare.duration"), list.map(duration)], [t("compare.places"), list.map((j) => j.places.join(", "))], ...COMPARE_KEYS.map((k): [string, string[]] => [t(`p.${k}` as Key), list.map((j) => j.rows[k] || t("compare.none"))])];
  const differs = (v: string[]) => new Set(v).size > 1;
  return (
    <div>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-5">{Add || <p>{t("compare.max")}</p>}{list.length > 1 && <label className="flex min-h-11 items-center gap-3 font-medium"><input type="checkbox" className="size-5 accent-green" checked={diff} onChange={(e) => setDiff(e.target.checked)} />{t("compare.onlyDiff")}</label>}</div>
      <div className="-mx-5 overflow-x-auto px-5 sm:mx-0 sm:px-0" tabIndex={0} role="region" aria-label={t("compare.title")}>
        <table className="w-full table-fixed border-collapse text-start" style={{ minWidth: `${8 + list.length * 14}rem` }}>
          <thead><tr><td className="w-32 sm:w-44" />{list.map((j) => <th key={j.slug} scope="col" className="p-3 text-start align-top font-normal"><div className="shot aspect-[4/3]"><Image src={j.image} alt="" fill sizes="20rem" quality={60} /></div><Link href={href(`/journeys/${j.slug}`)} className="d3 mt-3 block hover:text-green">{j.title}</Link><button type="button" className="link min-h-11" onClick={() => change(j.slug)}>{t("compare.remove")}<span className="sr-only"> {j.title}</span></button></th>)}</tr></thead>
          <tbody>{rows.filter(([, v]) => !diff || differs(v)).map(([h, v]) => <tr key={h} className="border-t border-line align-top"><th scope="row" className="sticky start-0 bg-white py-4 pe-3 text-start font-semibold">{h}</th>{v.map((x, i) => <td key={i} className={`p-4 ${list.length > 1 && differs(v) ? "bg-mint font-medium" : "text-soft"}`}>{x}</td>)}</tr>)}</tbody>
          <tfoot><tr className="border-t border-line"><td />{list.map((j) => <td key={j.slug} className="p-3"><Link href={`${href(`/journeys/${j.slug}`)}#quote`} className="btn btn-primary w-full px-3">{t("cta.quote")}</Link></td>)}</tr></tfoot>
        </table>
      </div>
      {list.length > 1 && <p className="mt-4 text-soft">{t("compare.legend")}</p>}
      <div className="mt-8"><WhatsApp lines={[{ label: t("wa.comparing"), value: list.map((j) => j.title).join(", ") }]}>{t("compare.ask")}</WhatsApp></div>
    </div>
  );
}
