"use client";
import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import type { Result } from "@/app/(admin)/actions";
import { ActionForm, F, Sel } from "./form";
type Row = { key: number; from: number | null; description: string; qty: string; cost: string; price: string };
type Q = { title: string; currency: string; validUntil: string; locale: string; lines: { description: string; qty: number; cost: number; price: number }[]; included: string; excluded: string; terms: string };
/** `from` remembers which stored line a row came from, so a role that can't see costs doesn't erase them. */
export function QuoteForm({ q, save, costs }: { q: Q; save: (s: Result, f: FormData) => Promise<Result>; costs: boolean }) {
  const [rows, setRows] = useState<Row[]>(() => (q.lines.length ? q.lines.map((l, i) => ({ key: i, from: i, description: l.description, qty: String(l.qty), cost: String(l.cost), price: String(l.price) })) : [{ key: 0, from: null, description: "", qty: "1", cost: "", price: "" }]));
  const set = (k: number, p: Partial<Row>) => setRows((r) => r.map((x) => (x.key === k ? { ...x, ...p } : x)));
  const total = rows.reduce((s, r) => s + (+r.qty || 0) * (+r.price || 0), 0);
  const num = (r: Row, k: "qty" | "cost" | "price", label: string) => <label className="field text-[.9rem]"><span>{label}</span><input type="number" min={0} step="any" required={k !== "cost"} className="input min-h-11" value={r[k]} onChange={(e) => set(r.key, { [k]: e.target.value })} /></label>;
  // Saved rows get new positions on the server, so the form restarts from the stored lines after each save.
  return (
    <ActionForm action={async (s, f) => { const r = await save(s, f); if (r?.ok) setRows((x) => x.map((y, i) => ({ ...y, from: i }))); return r; }} label="Save draft">
      <input type="hidden" name="lines" value={JSON.stringify(rows.map((r) => ({ description: r.description, qty: +r.qty, cost: +r.cost || 0, price: +r.price, from: r.from })))} />
      <div className="grid gap-4 sm:grid-cols-2"><div className="sm:col-span-2"><F label="Title"><input name="title" defaultValue={q.title} required dir="auto" className="input min-h-11" /></F></div><F label="Currency"><Sel name="currency" value={q.currency} options={{ EGP: "EGP", USD: "USD", EUR: "EUR", GBP: "GBP", SAR: "SAR", AED: "AED" }} /></F><F label="Valid until"><input name="validUntil" type="date" defaultValue={q.validUntil} required className="input min-h-11" /></F><F label="Customer's language"><Sel name="locale" value={q.locale} options={{ en: "English", ar: "Arabic" }} /></F></div>
      <h2 className="mb-2 mt-8 text-lg font-semibold">Lines</h2>
      <ul className="space-y-4">{rows.map((r, i) => <li key={r.key} className={`grid gap-3 border-t border-line pt-4 ${costs ? "sm:grid-cols-[1fr_5rem_7rem_7rem_2.75rem]" : "sm:grid-cols-[1fr_5rem_7rem_2.75rem]"}`}><label className="field text-[.9rem]"><span>Description</span><input required maxLength={300} dir="auto" className="input min-h-11" value={r.description} onChange={(e) => set(r.key, { description: e.target.value })} /></label>{num(r, "qty", "Quantity")}{costs && num(r, "cost", "Unit cost")}{num(r, "price", "Unit price")}<button type="button" className="icon-btn self-end hover:bg-mint" aria-label={`Remove line ${i + 1}`} disabled={rows.length === 1} onClick={() => setRows(rows.filter((x) => x.key !== r.key))}><Trash2 className="size-5" aria-hidden /></button></li>)}</ul>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-4"><button type="button" className="btn btn-line min-h-11" onClick={() => setRows([...rows, { key: Math.max(...rows.map((x) => x.key)) + 1, from: null, description: "", qty: "1", cost: "", price: "" }])}><Plus className="size-5" aria-hidden />Add line</button><p className="text-lg font-semibold tabular-nums">Total {new Intl.NumberFormat("en-GB").format(total)}</p></div>
      <div className="mt-6 grid gap-4 sm:grid-cols-2"><F label="Included"><textarea name="included" defaultValue={q.included} dir="auto" className="input min-h-24" /></F><F label="Not included"><textarea name="excluded" defaultValue={q.excluded} dir="auto" className="input min-h-24" /></F><div className="sm:col-span-2"><F label="Payment and cancellation terms"><textarea name="terms" defaultValue={q.terms} dir="auto" className="input min-h-24" /></F></div></div>
    </ActionForm>
  );
}
