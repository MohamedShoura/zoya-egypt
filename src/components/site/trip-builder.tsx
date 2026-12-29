"use client";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Key } from "@/dict/ui";
import type { PlaceCard } from "@/lib/cards";
import { nightsBetween, outline } from "@/lib/itinerary";
import { fmtDate } from "@/lib/locales";
import { useI18n } from "./i18n";
import { contactOf, ContactFields, Field, useLead } from "./lead-form";
import { track } from "./track";

export type BuilderPlace = PlaceCard & { highlights: string[]; minNights: number };
type State = { from: string; to: string[]; start: string; end: string; nights: number; flexible: boolean; adults: number; children: number; ages: string[]; budget: string; amount: string; currency: string; hotel: string; rooms: number; meals: string; likes: string[]; extras: string[]; notes: string };
const EMPTY: State = { from: "", to: [], start: "", end: "", nights: 0, flexible: false, adults: 2, children: 0, ages: [], budget: "", amount: "", currency: "EGP", hotel: "", rooms: 1, meals: "", likes: [], extras: [], notes: "" };
const STEPS = ["from", "to", "when", "who", "budget", "stay", "likes", "extras", "review", "send"] as const;
const KEY = "zoya_builder";
const EXTRAS = ["flights", "airport", "driver", "guide", "domestic", "cruise"] as const;
const HOTELS = ["simple", "comfort", "luxury", "boutique"] as const;
const MEALS = ["breakfast", "half", "full", "undecided"] as const;
const BUDGETS = ["value", "comfort", "premium", "unsure"] as const;

/** Ten short steps. Answers stay in this browser until the traveller sends them. */
export function TripBuilder({ places, tags, initial }: { places: BuilderPlace[]; tags: { value: string; label: string }[]; initial: Partial<State> }) {
  const { t, locale, href } = useI18n();
  const router = useRouter();
  const still = useReducedMotion();
  const [s, setS] = useState<State>({ ...EMPTY, ...initial });
  const [step, setStep] = useState(0);
  const [warn, setWarn] = useState("");
  const [restored, setRestored] = useState(false);
  const { errors, busy, done, send } = useLead();
  const head = useRef<HTMLHeadingElement>(null);
  const started = useRef(false);
  const seeded = Object.keys(initial).length > 0;
  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) ?? "null");
      // A saved draft lives in browser storage, which is only readable after hydration.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (v && !seeded && Array.isArray(v.s?.to)) { setS({ ...EMPTY, ...v.s }); setStep(Math.min(v.step ?? 0, 8)); setRestored(true); }
    } catch {}
  }, [seeded]);
  const set = (p: Partial<State>) => {
    if (!started.current) { started.current = true; track("builder_start"); }
    setWarn("");
    setS((x) => { const n = { ...x, ...p }; try { localStorage.setItem(KEY, JSON.stringify({ s: n, step })); } catch {} return n; });
  };
  const go = (n: number) => {
    const k = STEPS[step];
    if (n > step) {
      if (k === "to" && !s.to.length) return setWarn(t("b.needPlace"));
      if (k === "when" && s.start && s.end && s.end <= s.start) return setWarn(t("err.dates"));
    }
    setWarn(""); setStep(n);
    try { localStorage.setItem(KEY, JSON.stringify({ s, step: n })); } catch {}
    requestAnimationFrame(() => { head.current?.focus({ preventScroll: true }); if ((head.current?.getBoundingClientRect().top ?? 0) < 80) window.scrollTo({ top: 0 }); });
  };
  const toggle = (k: "to" | "likes" | "extras", v: string) => set({ [k]: s[k].includes(v) ? s[k].filter((x) => x !== v) : [...s[k], v] });
  const nights = nightsBetween(s.start, s.end) ?? (s.nights || null);
  const chosen = s.to.flatMap((k) => places.find((p) => p.slug === k) ?? []);
  const plan = outline(chosen, nights);
  const dropped = chosen.length - plan.length;
  const people = s.adults + s.children;
  const label = (g: string, v: string) => (v ? t(`${g}.${v}` as Key) : t("b.open"));
  const rows: [string, string, number][] = [
    [t("b.from"), s.from || t("b.open"), 0],
    [t("b.when"), s.start ? `${fmtDate(s.start, locale)}${s.end ? ` ${t("to")} ${fmtDate(s.end, locale)}` : ""}${s.flexible ? ` (${t("b.flexible")})` : ""}` : nights ? t("b.nightsOpen", { n: nights }) : t("b.open"), 2],
    [t("b.who"), `${t("b.adultsN", { n: s.adults })}${s.children ? `, ${t("b.childrenN", { n: s.children })}${s.ages.filter(Boolean).length ? ` (${s.ages.filter(Boolean).join(locale === "ar" ? "، " : ", ")})` : ""}` : ""}`, 3],
    [t("b.budget"), s.amount ? `${s.amount} ${s.currency}` : label("budget", s.budget), 4],
    [t("b.stay"), `${label("hotel", s.hotel)}, ${t("b.roomsN", { n: s.rooms })}, ${label("meals", s.meals)}`, 5],
    [t("b.likes"), s.likes.map((l) => tags.find((x) => x.value === l)?.label).join(locale === "ar" ? "، " : ", ") || t("b.open"), 6],
    [t("b.extras"), s.extras.map((e) => t(`extra.${e}` as Key)).join(locale === "ar" ? "، " : ", ") || t("b.open"), 7],
  ];
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const r = await send({
      kind: "trip", contact: contactOf(f), consent: f.get("consent") === "on" ? true : (false as never), website: String(f.get("website") ?? ""), destinations: s.to, startDate: s.start, endDate: s.end, travellers: people, budget: s.amount ? `${s.amount} ${s.currency}` : s.budget,
      details: { from: s.from, nights: nights ?? 0, flexible: s.flexible, adults: s.adults, children: s.children, ages: s.ages.filter(Boolean), hotel: s.hotel, rooms: s.rooms, meals: s.meals, likes: s.likes, extras: s.extras, message: s.notes },
    });
    if (!r) return requestAnimationFrame(() => document.querySelector<HTMLElement>("[aria-invalid]")?.focus());
    track("builder_complete");
    try { localStorage.removeItem(KEY); } catch {}
    router.push(href(`/plan/${r.token}`));
  }
  const reset = () => { try { localStorage.removeItem(KEY); } catch {} setS(EMPTY); setStep(0); setRestored(false); };
  const Choice = ({ g, opts, k }: { g: string; opts: readonly string[]; k: "budget" | "hotel" | "meals" }) => (
    <div role="radiogroup" aria-label={t(`b.${k}` as Key)} className="grid gap-3 sm:grid-cols-2">
      {opts.map((o) => (
        <label key={o} className="flex min-h-16 items-center gap-4 border border-[#8fa79d] px-5 py-4 transition-colors hover:border-green has-checked:border-green has-checked:bg-mint has-focus-visible:outline-3 has-focus-visible:outline-star">
          <input type="radio" name={k} className="size-5 shrink-0 accent-green" checked={s[k] === o} onChange={() => set({ [k]: o })} />
          <span><span className="block font-semibold">{t(`${g}.${o}` as Key)}</span>{k === "budget" && <span className="block text-soft">{t(`budget.${o}Text` as Key)}</span>}</span>
        </label>
      ))}
    </div>
  );
  const k = STEPS[step];
  return (
    <div className="grid gap-12 lg:grid-cols-[1fr_22rem] lg:gap-20">
      <div>
        <div className="flex items-center gap-4">
          <p className="shrink-0 font-semibold text-green" aria-live="polite">{t("b.step", { n: step + 1, m: STEPS.length })}</p>
          <div className="h-px flex-1 bg-line" aria-hidden><div className="relative h-px bg-green transition-[width] duration-700" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}><svg viewBox="0 0 40 40" className="absolute -top-2.5 end-0 size-5 text-green" fill="currentColor"><path d="M20 0c1.400 12 6.600 18.600 20 20-13.400 1.400-18.600 8-20 20-1.400-12-6.600-18.600-20-20C13.400 18.600 18.600 12 20 0Z" /></svg></div></div>
        </div>
        {restored && <p className="mt-4 text-soft">{t("b.restored")} <button type="button" className="link min-h-11" onClick={reset}>{t("b.reset")}</button></p>}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={k} initial={still ? false : { opacity: 0, x: locale === "ar" ? -24 : 24 }} animate={{ opacity: 1, x: 0 }} exit={still ? undefined : { opacity: 0 }} transition={{ duration: 0.25 }} className="min-h-[22rem]">
            <h2 ref={head} tabIndex={-1} className="d2 mt-6 outline-none">{t(`b.${k}Q` as Key)}</h2>
            <p className="lead mt-3">{t(`b.${k}Hint` as Key)}</p>
            <div className="mt-8">
              {k === "from" && (<>
                <Field label={t("b.city")}>{(p) => <input {...p} value={s.from} maxLength={80} onChange={(e) => set({ from: e.target.value })} autoComplete="address-level2" />}</Field>
                <div className="mt-4 flex flex-wrap gap-2">{(["cairo", "alex", "riyadh", "jeddah", "dubai", "kuwait", "london"] as const).map((c) => <button key={c} type="button" className="chip" aria-pressed={s.from === t(`city.${c}`)} onClick={() => set({ from: t(`city.${c}`) })}>{t(`city.${c}`)}</button>)}</div>
              </>)}
              {k === "to" && (["egypt", "world"] as const).map((r) => (
                <fieldset key={r} className="mb-8"><legend className="mb-3 text-lg font-semibold">{t(`nav.${r}`)}</legend>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3 xl:grid-cols-4">
                    {places.filter((p) => p.region === r).map((p) => (
                      // eslint-disable-next-line react-hooks/refs -- toggle only reads the ref when clicked
                      <button key={p.slug} type="button" aria-pressed={s.to.includes(p.slug)} onClick={() => toggle("to", p.slug)} className="group text-start">
                        <span className="shot block aspect-[5/4] outline-3 outline-offset-2 outline-transparent transition-[outline-color] group-aria-pressed:outline-green"><Image src={p.image} alt="" fill sizes="14rem" quality={60} />
                          {s.to.includes(p.slug) && <span className="absolute end-2 top-2 grid size-8 place-items-center rounded-full bg-green font-semibold text-white">{s.to.indexOf(p.slug) + 1}</span>}</span>
                        <span className="mt-2 block font-medium group-aria-pressed:text-green">{p.name}</span>
                      </button>
                    ))}
                  </div>
                </fieldset>
              ))}
              {k === "when" && (<>
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label={t("search.depart")}>{(p) => <input {...p} type="date" min={new Date().toISOString().slice(0, 10)} value={s.start} onChange={(e) => set({ start: e.target.value })} />}</Field>
                  <Field label={t("search.return")}>{(p) => <input {...p} type="date" min={s.start || new Date().toISOString().slice(0, 10)} value={s.end} onChange={(e) => set({ end: e.target.value })} />}</Field>
                </div>
                {!nightsBetween(s.start, s.end) && <div className="mt-6"><Field label={t("b.nights")} hint={t("b.nightsHint")}>{(p) => <input {...p} type="number" min={0} max={60} value={s.nights || ""} onChange={(e) => set({ nights: Math.min(60, +e.target.value || 0) })} className="input max-w-40" />}</Field></div>}
                <label className="mt-5 flex min-h-11 items-center gap-3"><input type="checkbox" className="size-5 accent-green" checked={s.flexible} onChange={(e) => set({ flexible: e.target.checked })} />{t("b.flexibleLabel")}</label>
              </>)}
              {k === "who" && (<>
                {(["adults", "children"] as const).map((w) => (
                  <div key={w} className="flex max-w-md items-center justify-between border-b border-line py-4">
                    <span className="text-lg font-semibold">{t(`search.${w}`)}</span>
                    <span className="flex items-center gap-4">
                      <button type="button" className="icon-btn border border-[#8fa79d] text-xl" aria-label={t("b.less", { x: t(`search.${w}`) })} disabled={s[w] <= (w === "adults" ? 1 : 0)} onClick={() => set({ [w]: s[w] - 1, ...(w === "children" ? { ages: s.ages.slice(0, s.children - 1) } : {}) })}>−</button>
                      <output className="w-8 text-center text-xl font-semibold" aria-live="polite">{s[w]}</output>
                      <button type="button" className="icon-btn border border-[#8fa79d] text-xl" aria-label={t("b.more", { x: t(`search.${w}`) })} disabled={s[w] >= (w === "adults" ? 60 : 12)} onClick={() => set({ [w]: s[w] + 1 })}>+</button>
                    </span>
                  </div>
                ))}
                <div className="mt-6 grid max-w-xl grid-cols-2 gap-4 sm:grid-cols-3">{Array.from({ length: s.children }, (_, n) => <Field key={n} label={t("search.age", { n: n + 1 })}>{(p) => <select {...p} value={s.ages[n] ?? ""} onChange={(e) => { const a = [...s.ages]; a[n] = e.target.value; set({ ages: Array.from(a, (x) => x ?? "") }); }}><option value="">{t("search.choose")}</option>{Array.from({ length: 18 }, (_, a) => <option key={a} value={a}>{a === 0 ? t("search.infant") : a}</option>)}</select>}</Field>)}</div>
              </>)}
              {k === "budget" && (<>{Choice({ g: "budget", opts: BUDGETS, k: "budget" })}
                <div className="mt-6 grid max-w-md grid-cols-[1fr_8rem] items-end gap-3"><Field label={t("b.amount")}>{(p) => <input {...p} inputMode="numeric" maxLength={12} value={s.amount} onChange={(e) => set({ amount: e.target.value.replace(/[^\d,.٠-٩]/g, "") })} />}</Field><Field label={t("b.currency")}>{(p) => <select {...p} value={s.currency} onChange={(e) => set({ currency: e.target.value })}>{["EGP", "USD", "EUR", "SAR", "AED"].map((c) => <option key={c}>{c}</option>)}</select>}</Field></div></>)}
              {k === "stay" && (<>{Choice({ g: "hotel", opts: HOTELS, k: "hotel" })}<h3 className="mb-3 mt-8 text-lg font-semibold">{t("b.meals")}</h3>{Choice({ g: "meals", opts: MEALS, k: "meals" })}<div className="mt-6 max-w-40"><Field label={t("search.rooms")}>{(p) => <input {...p} type="number" min={1} max={100} value={s.rooms} onChange={(e) => set({ rooms: Math.max(1, Math.min(100, +e.target.value || 1)) })} />}</Field></div></>)}
              {k === "likes" && <div className="flex flex-wrap gap-2.5">{tags.map((g) => <button key={g.value} type="button" className="chip" aria-pressed={s.likes.includes(g.value)} onClick={() => toggle("likes", g.value)}>{g.label}</button>)}</div>}
              {k === "extras" && (<><div className="grid gap-x-8 sm:grid-cols-2">{EXTRAS.map((x) => <label key={x} className="flex min-h-14 items-center gap-4 border-b border-line"><input type="checkbox" className="size-5 accent-green" checked={s.extras.includes(x)} onChange={() => toggle("extras", x)} /><span className="font-medium">{t(`extra.${x}`)}</span></label>)}</div>
                <div className="mt-6"><Field label={t("b.notes")} hint={t("form.messageHint")}>{(p) => <textarea {...p} maxLength={1500} value={s.notes} onChange={(e) => set({ notes: e.target.value })} />}</Field></div></>)}
              {k === "review" && (<>
                <ol className="border-s border-green ps-7">
                  {plan.map((p) => (
                    <li key={p.slug} className="relative pb-7 last:pb-0"><svg viewBox="0 0 40 40" className="absolute -start-[2.3rem] top-1 size-5 text-green" fill="currentColor" aria-hidden><path d="M20 0c1.400 12 6.600 18.600 20 20-13.400 1.400-18.600 8-20 20-1.400-12-6.600-18.600-20-20C13.400 18.600 18.600 12 20 0Z" /></svg>
                      <h3 className="d3">{p.name}</h3><p className="font-medium">{t(p.nights === 1 ? "b.night" : "b.nightsN", { n: p.nights })}, {t("b.fromDay", { n: p.from })}</p><p className="mt-1 text-soft">{p.ideas.join(locale === "ar" ? "، " : ", ")}</p></li>
                  ))}
                </ol>
                {dropped > 0 && <p className="mt-4 font-medium text-alert">{t("b.tooMany")}</p>}
                <dl className="mt-10">{rows.map(([a, b, n]) => <div key={a} className="grid grid-cols-[1fr_auto] gap-x-4 border-t border-line py-3 sm:grid-cols-[10rem_1fr_auto]"><dt className="text-soft">{a}</dt><dd className="col-start-1 font-medium sm:col-start-2">{b}</dd><dd className="col-start-2 row-span-2 row-start-1 sm:col-start-3"><button type="button" className="link min-h-11" onClick={() => go(n)}>{t("b.edit")}<span className="sr-only"> {a}</span></button></dd></div>)}</dl>
                <p className="mt-4 text-soft">{t("b.reviewNote")}</p>
              </>)}
              {k === "send" && (
                <form id="b-send" onSubmit={submit} noValidate className="grid gap-5 sm:grid-cols-2"><ContactFields errors={errors} />{errors.form && <p className="error sm:col-span-full" role="alert">{errors.form}</p>}{(errors.startDate || errors.endDate) && <p className="error sm:col-span-full" role="alert">{errors.startDate ?? errors.endDate}</p>}</form>
              )}
            </div>
          </motion.div>
        </AnimatePresence>
        {warn && <p className="error mt-6" role="alert">{warn}</p>}
        <div className="mt-10 flex items-center gap-3 border-t border-line pt-6">
          {step > 0 && <button type="button" className="btn btn-line" onClick={() => go(step - 1)}>{t("b.back")}</button>}
          {k === "send" ? <button form="b-send" className="btn btn-primary ms-auto px-8" disabled={busy || !!done}>{t(busy || done ? "form.sending" : "b.submit")}</button> : <button type="button" className="btn btn-primary ms-auto px-10" onClick={() => go(step + 1)}>{t(k === "extras" ? "b.toReview" : k === "review" ? "b.toSend" : "b.next")}</button>}
        </div>
      </div>
      <aside className="hidden lg:block" aria-label={t("b.sofar")}>
        <div className="sticky top-28 border-t-4 border-green bg-mist p-7">
          <h2 className="d3">{t("b.sofar")}</h2>
          <p className="mt-3 text-lg font-medium">{chosen.length ? chosen.map((c) => c.name).join(locale === "ar" ? "، " : ", ") : t("b.nowhere")}</p>
          <dl className="mt-4">{rows.filter((r) => r[2] <= Math.max(step, 0)).map(([a, b]) => <div key={a} className="border-t border-line py-2.5"><dt className="text-[.95rem] text-soft">{a}</dt><dd className="font-medium">{b}</dd></div>)}</dl>
        </div>
      </aside>
    </div>
  );
}
