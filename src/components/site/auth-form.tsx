"use client";
import { startTransition, useActionState, useState } from "react";
import type { Key } from "@/dict/ui";
import { accountAuth } from "@/app/(site)/actions";
import { useI18n } from "./i18n";
import { Field } from "./lead-form";
export function AuthForm() {
  const { t } = useI18n();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [state, action, busy] = useActionState(accountAuth, null);
  return (
    <div className="max-w-md">
      <div role="group" aria-label={t("nav.account")} className="mb-7 flex gap-2">{(["login", "signup"] as const).map((m) => <button key={m} type="button" className="chip" aria-pressed={mode === m} onClick={() => setMode(m)}>{t(`ac.${m}`)}</button>)}</div>
      <form action={action} onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); startTransition(() => action(f)); }} className="grid gap-5"><input type="hidden" name="mode" value={mode} />
        {mode === "signup" && <Field label={t("form.name")} name="name">{(p) => <input {...p} required minLength={2} maxLength={120} autoComplete="name" />}</Field>}
        <Field label={t("form.email")} name="email">{(p) => <input {...p} type="email" dir="ltr" required autoComplete="email" />}</Field>
        <Field label={t("ac.password")} name="password" hint={mode === "signup" ? t("ac.passwordHint") : undefined}>{(p) => <input {...p} type="password" dir="ltr" required minLength={mode === "signup" ? 10 : 1} maxLength={200} autoComplete={mode === "signup" ? "new-password" : "current-password"} />}</Field>
        {state?.error && <p className="error" role="alert">{t(`err.${state.error}` as Key)}</p>}
        <button className="btn btn-primary" disabled={busy}>{t(busy ? "form.sending" : (`ac.${mode}` as Key))}</button></form>
      <p className="mt-5 text-soft">{t("ac.note")}</p>
    </div>
  );
}
