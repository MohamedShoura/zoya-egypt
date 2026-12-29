"use client";
import Link from "next/link";
import { useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { submitLead } from "@/app/(site)/actions";
import type { Key } from "@/dict/ui";
import type { LeadDraft } from "@/lib/lead-schema";
import { useI18n } from "./i18n";
import { track, visitSource } from "./track";

type Partial_ = Partial<Omit<LeadDraft, "contact" | "consent">> & { kind: LeadDraft["kind"] };
type Errors = Record<string, string>;
export type Done = { ref: string; token: string };

export function useLead() {
  const { t, locale } = useI18n();
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<Done | null>(null);
  async function send(d: Omit<LeadDraft, "locale">) {
    setBusy(true);
    setErrors({});
    try {
      const r = await submitLead({ ...d, locale } as LeadDraft, visitSource());
      if (r.ok) {
        track("form_submit", d.kind);
        track(d.kind === "corporate" ? "corporate_inquiry" : "quote_request", d.journey || d.kind);
        setDone({ ref: r.ref, token: r.token });
        return { ref: r.ref, token: r.token };
      }
      setErrors(Object.fromEntries(Object.entries(r.errors).map(([k, v]) => [k, t(`err.${v}` as Key) ?? t("err.server")])));
    } catch {
      setErrors({ form: t("err.server") });
    } finally {
      setBusy(false);
    }
    return null;
  }
  return { errors, setErrors, busy, done, send };
}

export function Field({ label, name, error, hint, children }: { label: string; name?: string; error?: string; hint?: string; children: (p: { id: string; name?: string; "aria-invalid"?: true; "aria-describedby"?: string; className: string }) => ReactNode }) {
  const id = useId();
  const d = [hint && `${id}-h`, error && `${id}-e`].filter(Boolean).join(" ") || undefined;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {hint && <span id={`${id}-h`} className="hint">{hint}</span>}
      {children({ id, name, className: "input", ...(error ? { "aria-invalid": true as const } : {}), ...(d ? { "aria-describedby": d } : {}) })}
      {error && <span id={`${id}-e`} className="error" role="alert">{error}</span>}
    </div>
  );
}
/** Name, one way to reach the person, consent. Shared by every form so the rules are the same everywhere. */
export function ContactFields({ errors, company = false }: { errors: Errors; company?: boolean }) {
  const { t, href } = useI18n();
  return (
    <>
      {company && <Field label={t("form.company")} name="company" error={errors["contact.company"]}>{(p) => <input {...p} autoComplete="organization" maxLength={160} required />}</Field>}
      <Field label={t("form.name")} name="name" error={errors["contact.name"]}>{(p) => <input {...p} autoComplete="name" maxLength={120} required />}</Field>
      <Field label={t("form.phone")} name="phone" error={errors["contact.phone"]}>{(p) => <input {...p} type="tel" inputMode="tel" dir="ltr" autoComplete="tel" maxLength={30} className="input rtl:text-end" />}</Field>
      <Field label={t("form.email")} name="email" error={errors["contact.email"]}>{(p) => <input {...p} type="email" dir="ltr" autoComplete="email" maxLength={160} className="input rtl:text-end" />}</Field>
      <Field label={t("form.prefers")} name="prefers">{(p) => <select {...p} defaultValue="whatsapp"><option value="whatsapp">WhatsApp</option><option value="phone">{t("form.call")}</option><option value="email">{t("form.email")}</option></select>}</Field>
      <div className="hidden" aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <div className="sm:col-span-full">
        <label className="flex items-start gap-3 py-1"><input type="checkbox" name="consent" required className="mt-1 size-5 shrink-0 accent-green" /><span>{t("form.consent")} <Link href={href("/privacy")} className="link" target="_blank">{t("form.privacy")}</Link></span></label>
        {errors.consent && <p className="error" role="alert">{errors.consent}</p>}
      </div>
    </>
  );
}
export const contactOf = (f: FormData) => ({ name: String(f.get("name") ?? ""), phone: String(f.get("phone") ?? ""), email: String(f.get("email") ?? "").trim(), company: String(f.get("company") ?? ""), prefers: (f.get("prefers") ?? "whatsapp") as "whatsapp" | "phone" | "email" });

export function Thanks({ done, summary = true }: { done: Done; summary?: boolean }) {
  const { t, href } = useI18n();
  return (
    <div role="status" className="border-s-4 border-green bg-mint p-6 sm:p-8">
      <h2 className="d3">{t("thanks.title")}</h2>
      <p className="mt-2">{t("thanks.text")}</p>
      <p className="mt-4">{t("thanks.ref")}: <strong className="font-semibold" dir="ltr">{done.ref}</strong></p>
      {summary && <Link href={href(`/plan/${done.token}`)} className="btn btn-primary mt-5">{t("thanks.open")}</Link>}
    </div>
  );
}

type Extra = "message" | "dates" | "travellers" | "call";
/** Short request form for journeys, contact, consultation and the concierge. */
export function LeadForm({ base, extras = ["message"], submit, cols = true, onDone }: { base: Partial_; extras?: Extra[]; submit?: string; cols?: boolean; onDone?: (d: Done) => void }) {
  const { t } = useI18n();
  const { errors, busy, done, send } = useLead();
  const form = useRef<HTMLFormElement>(null);
  if (done) return <Thanks done={done} />;
  async function go(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const details = { ...base.details } as NonNullable<LeadDraft["details"]>;
    for (const k of ["message", "callDate", "callTime"]) if (f.get(k)) details[k] = String(f.get(k));
    const r = await send({ ...base, contact: contactOf(f), consent: f.get("consent") === "on" ? true : (false as never), website: String(f.get("website") ?? ""), startDate: String(f.get("startDate") ?? base.startDate ?? ""), travellers: f.get("travellers") ? Number(f.get("travellers")) : base.travellers, details });
    if (r) onDone?.(r);
    else requestAnimationFrame(() => form.current?.querySelector<HTMLElement>("[aria-invalid]")?.focus());
  }
  return (
    <form ref={form} onSubmit={go} noValidate className={`grid gap-5 ${cols ? "sm:grid-cols-2" : ""}`}>
      {extras.includes("dates") && <Field label={t("form.when")} name="startDate" error={errors.startDate}>{(p) => <input {...p} type="date" min={new Date().toISOString().slice(0, 10)} suppressHydrationWarning />}</Field>}
      {extras.includes("travellers") && <Field label={t("form.travellers")} name="travellers" error={errors.travellers}>{(p) => <input {...p} type="number" min={1} max={5000} defaultValue={2} />}</Field>}
      {extras.includes("call") && (<>
        <Field label={t("form.callDate")} name="callDate">{(p) => <input {...p} type="date" min={new Date().toISOString().slice(0, 10)} suppressHydrationWarning />}</Field>
        <Field label={t("form.callTime")} name="callTime">{(p) => <select {...p} defaultValue="any"><option value="any">{t("form.anytime")}</option><option value="morning">{t("form.morning")}</option><option value="afternoon">{t("form.afternoon")}</option><option value="evening">{t("form.evening")}</option></select>}</Field>
      </>)}
      <ContactFields errors={errors} />
      {extras.includes("message") && <div className="sm:col-span-full">{<Field label={t("form.message")} name="message" hint={t("form.messageHint")}>{(p) => <textarea {...p} maxLength={2000} />}</Field>}</div>}
      <div className="sm:col-span-full">
        {errors.form && <p className="error mb-3" role="alert">{errors.form}</p>}
        <button className="btn btn-primary w-full sm:w-auto sm:px-10" disabled={busy}>{busy ? t("form.sending") : (submit ?? t("form.send"))}</button>
      </div>
    </form>
  );
}

export function Newsletter({ action }: { action: (locale: string, email: string) => Promise<{ ok: boolean }> }) {
  const { t, locale } = useI18n();
  const [state, setState] = useState<"" | "ok" | "bad" | "busy">("");
  return (
    <form noValidate onSubmit={async (e) => { e.preventDefault(); const email = String(new FormData(e.currentTarget).get("email")); setState("busy"); try { setState((await action(locale, email)).ok ? "ok" : "bad"); } catch { setState("bad"); } }}>
      <label htmlFor="nl" className="block font-semibold">{t("news.label")}</label>
      {state === "ok" ? <p role="status" className="mt-3">{t("news.ok")}</p> : (
        <div className="mt-3 flex">
          <input id="nl" name="email" type="email" dir="ltr" required autoComplete="email" aria-invalid={state === "bad" || undefined} aria-describedby={state === "bad" ? "nl-e" : undefined} placeholder="name@example.com" className="input min-w-0 rounded-e-none rtl:rounded-e-[3px] rtl:rounded-s-none" />
          <button disabled={state === "busy"} className="btn btn-white shrink-0 rounded-s-none rtl:rounded-e-none rtl:rounded-s-[3px]">{t("news.go")}</button>
        </div>
      )}
      {state === "bad" && <p id="nl-e" role="alert" className="mt-2 font-semibold">{t("err.email")}</p>}
      <p className="mt-2 text-[.95rem] text-[#bcd0d9]">{t("news.note")}</p>
    </form>
  );
}
