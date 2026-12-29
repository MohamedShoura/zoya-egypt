"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useI18n } from "./i18n";
const WHO = ["solo", "couple", "family", "friends", "team"] as const;
const LEN = [3, 5, 7, 10, 14];
/** The trip builder starts as one sentence with three gaps. */
export function Sentence({ places }: { places: { value: string; label: string }[] }) {
  const { t, href } = useI18n();
  const router = useRouter();
  const [to, setTo] = useState(places[0]?.value ?? ""), [n, setN] = useState(7), [who, setWho] = useState<(typeof WHO)[number]>("couple");
  const gap = "mx-1 inline-block max-w-full appearance-none border-b-2 border-current bg-transparent px-1 text-green outline-offset-4 field-sizing-content hover:text-green-deep [&>option]:font-body [&>option]:text-base [&>option]:text-ink";
  return (
    <form onSubmit={(e) => { e.preventDefault(); router.push(`${href("/plan")}?to=${to}&nights=${n}&who=${who}`); }}>
      <p className="d2 max-w-[17em] !leading-[1.45]">
        {t("sent.a")} <select aria-label={t("search.to")} className={gap} value={to} onChange={(e) => setTo(e.target.value)}>{places.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}</select> {t("sent.b")} <select aria-label={t("search.length")} className={gap} value={n} onChange={(e) => setN(+e.target.value)}>{LEN.map((x) => <option key={x} value={x}>{t(x > 10 ? "sent.nightsMany" : "sent.nights", { n: x })}</option>)}</select> {t("sent.c")} <select aria-label={t("search.adults")} className={gap} value={who} onChange={(e) => setWho(e.target.value as typeof who)}>{WHO.map((x) => <option key={x} value={x}>{t(`sent.${x}`)}</option>)}</select>{t("sent.end")}
      </p>
      <button className="btn btn-primary mt-9 px-8">{t("sent.go")}</button>
      <p className="mt-4 text-soft">{t("sent.note")}</p>
    </form>
  );
}
