"use client";
import { useRef, type FormEvent } from "react";
import type { Key } from "@/dict/ui";
import { useI18n } from "./i18n";
import { contactOf, ContactFields, Field, Thanks, useLead } from "./lead-form";
const TYPES = ["company", "pharma", "agency", "school", "ngo", "organizer", "other"] as const;
const EVENTS = ["trip", "conference", "incentive", "retreat", "launch", "exhibition", "school", "individual", "umrah"] as const;
const SERVICES = ["flights", "hotels", "transport", "venue", "registration", "programme", "social", "onsite"] as const;
/** Collects a full brief and opens a corporate opportunity in the CRM. */
export function CorporateForm({ defaultEvent = "" }: { defaultEvent?: string }) {
  const { t } = useI18n();
  const { errors, busy, done, send } = useLead();
  const ref = useRef<HTMLFormElement>(null);
  if (done) return <Thanks done={done} />;
  async function go(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget), v = (k: string) => String(f.get(k) ?? "");
    const r = await send({ kind: "corporate", contact: contactOf(f), consent: f.get("consent") === "on" ? true : (false as never), website: v("website"), destinations: [], startDate: v("start"), endDate: v("end"), travellers: v("people") ? Number(v("people")) : undefined, budget: v("budget"), details: { businessType: v("type"), eventType: v("event"), destination: v("destination"), services: f.getAll("services").map(String), accommodation: v("accommodation"), message: v("special") } });
    if (!r) requestAnimationFrame(() => ref.current?.querySelector<HTMLElement>("[aria-invalid]")?.focus());
  }
  const today = new Date().toISOString().slice(0, 10);
  const Part = ({ title, children }: { title: string; children: React.ReactNode }) => <fieldset className="grid gap-5 border-t border-line pt-7 sm:grid-cols-2"><legend className="d3 float-start mb-2 w-full sm:col-span-full">{title}</legend>{children}</fieldset>;
  return (
    <form ref={ref} onSubmit={go} noValidate data-builder className="grid gap-10">
      {Part({ title: t("co.part1"), children: <>
        <Field label={t("co.event")} name="event">{(p) => <select {...p} defaultValue={defaultEvent}><option value="">{t("search.choose")}</option>{EVENTS.map((x) => <option key={x} value={x}>{t(`co.e.${x}` as Key)}</option>)}</select>}</Field>
        <Field label={t("co.destination")} name="destination">{(p) => <input {...p} maxLength={160} placeholder={t("co.destinationHint")} />}</Field>
        <Field label={t("co.start")} name="start" error={errors.startDate}>{(p) => <input {...p} type="date" min={today} suppressHydrationWarning />}</Field>
        <Field label={t("co.end")} name="end" error={errors.endDate}>{(p) => <input {...p} type="date" min={today} suppressHydrationWarning />}</Field>
        <Field label={t("co.people")} name="people" error={errors.travellers}>{(p) => <input {...p} type="number" min={1} max={5000} />}</Field>
        <Field label={t("co.budget")} name="budget" hint={t("co.budgetHint")}>{(p) => <input {...p} maxLength={80} />}</Field>
      </> })}
      {Part({ title: t("co.part2"), children: <>
        <div className="flex flex-wrap gap-2.5 sm:col-span-full" role="group" aria-label={t("co.services")}>{SERVICES.map((x) => <label key={x} className="chip"><input type="checkbox" name="services" value={x} className="sr-only" />{t(`co.s.${x}` as Key)}</label>)}</div>
        <Field label={t("co.stay")} name="accommodation">{(p) => <textarea {...p} maxLength={1000} placeholder={t("co.stayHint")} />}</Field>
        <Field label={t("co.special")} name="special">{(p) => <textarea {...p} maxLength={2000} />}</Field>
      </> })}
      {Part({ title: t("co.part3"), children: <>
        <Field label={t("co.type")} name="type">{(p) => <select {...p} defaultValue="company">{TYPES.map((x) => <option key={x} value={x}>{t(`co.t.${x}` as Key)}</option>)}</select>}</Field>
        <ContactFields errors={errors} company />
      </> })}
      <div>{errors.form && <p role="alert" className="error mb-3">{errors.form}</p>}<button className="btn btn-primary w-full px-10 sm:w-auto" disabled={busy}>{t(busy ? "form.sending" : "co.send")}</button></div>
    </form>
  );
}
