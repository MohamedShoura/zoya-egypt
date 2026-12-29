"use client";
import { startTransition, useActionState, useId, type ReactNode } from "react";
import type { Result } from "@/app/(admin)/actions";
/** Form for admin actions. Submitting by hand keeps what was typed when the server answers with an error. */
export function ActionForm({ action, children, label = "Save", className = "", danger, line }: { action: (s: Result, f: FormData) => Promise<Result>; children?: ReactNode; label?: string; className?: string; danger?: boolean; line?: boolean }) {
  const [state, run, busy] = useActionState(action, null);
  return (
    <form action={run} onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter); startTransition(() => run(f)); }} className={className}>
      {children}
      <div className="mt-4 flex flex-wrap items-center gap-3 sm:col-span-full"><button disabled={busy} className={`btn min-h-11 ${danger ? "bg-alert text-white" : line ? "btn-line" : "btn-primary"}`}>{busy ? "Working" : label}</button><p role="status" className={state?.error ? "error" : "select-all break-all font-medium text-green"}>{state?.error ?? state?.ok}</p></div>
    </form>
  );
}
export function F({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) { return <label className="field text-[.95rem]"><span>{label}</span>{hint && <span className="hint">{hint}</span>}{children}</label>; }
export const Sel = ({ name, value, options, ...p }: { name: string; value?: string | null; options: Record<string, string>; "aria-label"?: string }) => <select key={value ?? ""} name={name} defaultValue={value ?? ""} className="input min-h-11" {...p}>{Object.entries(options).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>;
export function CopyLink({ url }: { url: string }) { const id = useId(); return <div className="flex gap-2"><label htmlFor={id} className="sr-only">Customer link</label><input id={id} readOnly className="input min-h-11" value={url} onFocus={(e) => e.target.select()} /><button type="button" className="btn btn-line min-h-11" onClick={(e) => { const b = e.currentTarget; void navigator.clipboard.writeText(url).then(() => { b.textContent = "Copied"; }); }}>Copy</button></div>; }
