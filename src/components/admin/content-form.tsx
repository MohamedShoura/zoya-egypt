"use client";
import { ArrowUp, Plus, Trash2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type ReactNode } from "react";
import { saveContent } from "@/app/(admin)/actions";
import type { ContentType, Field } from "@/lib/content-types";
import { VERIFICATION } from "@/lib/verification";
type L = { en: string; ar: string };
type Choice = { value: string; label: string };
type Meta = { slug: string; status: string; verification: string; sort: number; data: Record<string, unknown> };
const E: L = { en: "", ar: "" };
const start = (f: Field, v: unknown) => v ?? ({ l: E, ltext: E, llist: [], days: [], images: [], tags: [], slugs: [], dates: [], bool: false, number: f.key === "days" || f.key === "nights" ? 1 : null, select: f.options?.[0] ?? "", text: "", image: "", date: "" } as const)[f.kind];
function Pair({ v, on, long, label }: { v: L; on: (v: L) => void; long?: boolean; label: string }) {
  const T = long ? "textarea" : "input";
  return <div className="grid gap-3 lg:grid-cols-2">{(["en", "ar"] as const).map((l) => <T key={l} dir={l === "ar" ? "rtl" : "ltr"} lang={l} aria-label={`${label}, ${l === "en" ? "English" : "Arabic"}`} placeholder={l === "en" ? "English" : "العربية"} className={`input ${long ? "min-h-28" : "min-h-11"}`} value={v?.[l] ?? ""} onChange={(e) => on({ ...E, ...v, [l]: e.target.value })} />)}</div>;
}
function List<T>({ items, on, blank, render, name }: { items: T[]; on: (v: T[]) => void; blank: T; render: (v: T, set: (v: T) => void, i: number) => ReactNode; name: string }) {
  return <div className="space-y-3">{items.map((x, i) => <div key={i} className="flex items-start gap-1"><div className="min-w-0 flex-1">{render(x, (v) => on(items.map((y, k) => (k === i ? v : y))), i)}</div><button type="button" className="icon-btn hover:bg-mint" disabled={!i} aria-label={`Move ${name} ${i + 1} up`} onClick={() => { const n = [...items]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; on(n); }}><ArrowUp className="size-4" aria-hidden /></button><button type="button" className="icon-btn hover:bg-mint" aria-label={`Remove ${name} ${i + 1}`} onClick={() => on(items.filter((_, k) => k !== i))}><Trash2 className="size-4" aria-hidden /></button></div>)}<button type="button" className="btn btn-line min-h-11" onClick={() => on([...items, blank])}><Plus className="size-4" aria-hidden />Add</button></div>;
}
function Photos({ photos, value, on, many }: { photos: { path: string; alt: string }[]; value: string[]; on: (v: string[]) => void; many?: boolean }) {
  const [open, setOpen] = useState(false);
  return <div><div className="flex flex-wrap items-center gap-2">{value.filter(Boolean).map((p) => <span key={p} className="shot size-24"><Image src={p} alt={photos.find((x) => x.path === p)?.alt ?? ""} fill sizes="6rem" quality={60} /></span>)}<button type="button" className="btn btn-line min-h-11" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Done" : many ? "Choose photos" : "Choose photo"}</button></div>{open && <div className="mt-3 grid max-h-96 grid-cols-3 gap-2 overflow-y-auto border border-line p-2 sm:grid-cols-5 lg:grid-cols-7">{photos.map((p) => <button key={p.path} type="button" aria-pressed={value.includes(p.path)} title={p.alt} className="shot aspect-square outline-3 outline-offset-1 outline-transparent aria-pressed:outline-green" onClick={() => (many ? on(value.includes(p.path) ? value.filter((x) => x !== p.path) : [...value, p.path]) : (on([p.path]), setOpen(false)))}><Image src={p.path} alt={p.alt} fill sizes="9rem" quality={60} /></button>)}</div>}</div>;
}
/** One editor for every content type, drawn from the field list in lib/content-types. The server validates the same data again. */
export function ContentForm({ type, id, path, fields, photos, tags, initial, saved }: { type: ContentType; id: string | null; path?: string; fields: (Field & { choices?: Choice[] })[]; photos: { path: string; alt: string }[]; tags: Choice[]; initial: Meta; saved?: boolean }) {
  const router = useRouter();
  const [m, setM] = useState<Meta>(() => ({ ...initial, data: { ...initial.data, ...Object.fromEntries(fields.map((f) => [f.key, start(f, initial.data[f.key])])) } }));
  const [res, setRes] = useState<{ ok?: string; error?: string; fields?: Record<string, string> } | null>(saved ? { ok: "Saved" } : null);
  const [busy, go] = useTransition();
  const note = useRef<HTMLParagraphElement>(null);
  const set = (k: string, v: unknown) => setM((x) => ({ ...x, data: { ...x.data, [k]: v } }));
  const save = () => go(async () => { const r = await saveContent(type, id, m); setRes(r); if (r?.ok && !id && "id" in r && r.id) router.replace(`/admin/content/${type}/${r.id}?saved=1`); else if (r?.error) note.current?.focus(); });
  const chips = (all: Choice[], v: string[], k: string) => <div className="flex flex-wrap gap-2">{all.map((c) => <button key={c.value} type="button" className="chip" aria-pressed={v.includes(c.value)} onClick={() => set(k, v.includes(c.value) ? v.filter((x) => x !== c.value) : [...v, c.value])}>{c.label}</button>)}</div>;
  const control = (f: Field & { choices?: Choice[] }) => {
    const v = m.data[f.key], simple = { "aria-label": f.label, className: "input min-h-11 max-w-md" };
    switch (f.kind) {
      case "l": case "ltext": return <Pair label={f.label} long={f.kind === "ltext"} v={v as L} on={(x) => set(f.key, x)} />;
      case "llist": return <List name={f.label} items={v as L[]} blank={E} on={(x) => set(f.key, x)} render={(x, s) => <Pair label={f.label} long={f.key === "body"} v={x} on={s} />} />;
      case "days": return <List name="day" items={v as { title: L; text: L }[]} blank={{ title: E, text: E }} on={(x) => set(f.key, x)} render={(x, s, i) => <div className="space-y-2 border-s-2 border-green ps-3"><p className="font-semibold">Stage {i + 1}</p><Pair label="Stage title" v={x.title} on={(t) => s({ ...x, title: t })} /><Pair label="Stage text" long v={x.text} on={(t) => s({ ...x, text: t })} /></div>} />;
      case "tags": return chips(tags, v as string[], f.key);
      case "slugs": return chips(f.choices ?? [], v as string[], f.key);
      case "bool": return <label className="flex min-h-11 items-center gap-3"><input type="checkbox" className="size-5 accent-green" checked={!!v} onChange={(e) => set(f.key, e.target.checked)} />Yes</label>;
      case "select": return <select {...simple} value={String(v)} onChange={(e) => set(f.key, e.target.value)}>{f.options!.map((o) => <option key={o}>{o}</option>)}</select>;
      case "number": return <input {...simple} type="number" min={0} value={v === null ? "" : String(v)} onChange={(e) => set(f.key, e.target.value === "" ? null : +e.target.value)} />;
      case "image": return <Photos photos={photos} value={[String(v ?? "")]} on={(x) => set(f.key, x[0])} />;
      case "images": return <Photos many photos={photos} value={v as string[]} on={(x) => set(f.key, x)} />;
      case "dates": return <List name="date" items={v as string[]} blank="" on={(x) => set(f.key, x)} render={(x, s) => <input {...simple} type="date" value={x} onChange={(e) => s(e.target.value)} />} />;
      default: return <input {...simple} type={f.kind === "date" ? "date" : "text"} value={String(v ?? "")} onChange={(e) => set(f.key, e.target.value)} />;
    }
  };
  return (
    <form onSubmit={(e) => { e.preventDefault(); save(); }} noValidate>
      <div className="grid gap-5 rounded-[4px] border border-line bg-white p-5 sm:grid-cols-2 xl:grid-cols-4"><label className="field"><span>Web address</span><input className="input min-h-11" value={m.slug} aria-invalid={!!res?.fields?.slug} onChange={(e) => setM({ ...m, slug: e.target.value.toLowerCase().replace(/[\s_]+/g, "-") })} />{res?.fields?.slug && <span className="error">{res.fields.slug}</span>}</label><label className="field"><span>Status</span><select className="input min-h-11" value={m.status} onChange={(e) => setM({ ...m, status: e.target.value })}><option value="draft">Draft, hidden</option><option value="published">Published</option></select></label><label className="field"><span>Fact check</span><select className="input min-h-11" value={m.verification} onChange={(e) => setM({ ...m, verification: e.target.value })}>{Object.entries(VERIFICATION).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label><label className="field"><span>Order</span><input type="number" className="input min-h-11" value={m.sort} onChange={(e) => setM({ ...m, sort: +e.target.value })} /></label></div>
      <div className="mt-6 divide-y divide-line rounded-[4px] border border-line bg-white px-5">{fields.map((f) => <div key={f.key} role="group" aria-label={f.label} className="grid gap-2 py-5 xl:grid-cols-[12rem_1fr] xl:gap-6"><div><p className="font-semibold">{f.label}</p>{f.hint && <p className="hint">{f.hint}</p>}{res?.fields?.[f.key] && <p className="error">{res.fields[f.key]}</p>}</div><div className="min-w-0">{control(f)}</div></div>)}</div>
      <div className="sticky bottom-0 z-10 mt-6 flex flex-wrap items-center gap-4 border-t border-line bg-mist py-4"><button className="btn btn-primary min-h-11" disabled={busy}>{busy ? "Saving" : "Save"}</button>{path && id && initial.status === "published" && <Link className="btn btn-line min-h-11" target="_blank" href={`/en/${path}/${initial.slug}`}>View page</Link>}<p ref={note} tabIndex={-1} role="status" className={res?.error ? "error" : "font-medium text-green"}>{res?.error ?? res?.ok}</p></div>
    </form>
  );
}
