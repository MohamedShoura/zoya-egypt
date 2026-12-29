"use client";
import Link from "next/link";
import { ArrowUp, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { askConcierge, type ConciergeReply } from "@/app/(site)/actions";
import { useI18n } from "./i18n";
import { LeadForm } from "./lead-form";
import { Star } from "./marks";
import { track } from "./track";
import { WhatsApp } from "./whatsapp";

type Msg = { role: "user" | "assistant"; text: string; r?: ConciergeReply };
/** `embedded` is the full page version; otherwise a button opens a side panel. */
export function Concierge({ embedded = false }: { embedded?: boolean }) {
  const { t, locale, href } = useI18n();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState(false);
  const dlg = useRef<HTMLDialogElement>(null);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { if (msgs.length) end.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [msgs, busy, form]);
  async function ask(q: string) {
    q = q.trim();
    if (!q || busy) return;
    const next: Msg[] = [...msgs, { role: "user", text: q }];
    setMsgs(next); setText(""); setBusy(true); setForm(false);
    try {
      const r = await askConcierge(locale, next.map(({ role, text }) => ({ role, text })));
      setMsgs([...next, { role: "assistant", text: r.text, r }]);
      if (r.quote) setForm(true);
    } catch {
      setMsgs([...next, { role: "assistant", text: t("ai.fail") }]);
    }
    setBusy(false);
  }
  const last = msgs.findLast((m) => m.r)?.r;
  const said = msgs.filter((m) => m.role === "user").map((m) => m.text).join("\n").slice(0, 1800);
  const Body = (
    <div className="flex h-full min-h-0 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6" role="log" aria-live="polite" tabIndex={0} aria-label={t("ai.title")}>
        <p className="max-w-[34ch] text-lg leading-snug">{t("ai.hello")}</p>
        <p className="mt-2 text-[.95rem] text-soft">{t("ai.limits")}</p>
        {!msgs.length && <div className="mt-5 flex flex-wrap gap-2">{(["ai.q1", "ai.q2", "ai.q3", "ai.q4"] as const).map((k) => <button key={k} type="button" className="chip text-start" onClick={() => ask(t(k))}>{t(k)}</button>)}</div>}
        {msgs.map((m, i) => m.role === "user" ? <p key={i} className="ms-10 mt-5 whitespace-pre-wrap bg-green px-4 py-3 text-white">{m.text}</p> : (
          <div key={i} className="me-6 mt-5">
            <p className="whitespace-pre-line">{m.text}</p>
            {m.r && m.r.cards.length > 0 && <ul className="mt-3 border-t border-line">{m.r.cards.map((c) => <li key={c.path}><Link href={href(c.path)} onClick={() => dlg.current?.close()} className="block border-b border-line py-3 hover:text-green"><span className="font-semibold">{c.title}</span><span className="block text-[.95rem] text-soft">{c.note}</span></Link></li>)}</ul>}
          </div>
        ))}
        {busy && <p className="mt-5 text-soft" role="status">{t("ai.thinking")}</p>}
        {msgs.length > 0 && !busy && !form && <div className="mt-5 flex flex-wrap gap-2"><button type="button" className="chip" onClick={() => setForm(true)}>{t("ai.quote")}</button><WhatsApp className="chip" lines={[{ label: t("wa.asked"), value: said.slice(0, 400) }]}>{t("ai.human")}</WhatsApp></div>}
        {form && <div className="mt-6 border-t border-line pt-5"><h3 className="mb-4 text-lg font-semibold">{t("ai.formTitle")}</h3><LeadForm cols={false} extras={["dates", "travellers"]} base={{ kind: "concierge", destinations: last?.destinations ?? [], journey: last?.journey ?? "", details: { message: said } }} /></div>}
        <div ref={end} />
      </div>
      <form className="flex items-end gap-2 border-t border-line p-4" onSubmit={(e) => { e.preventDefault(); void ask(text); }}>
        <label className="sr-only" htmlFor="ai-in">{t("ai.ask")}</label>
        <textarea id="ai-in" rows={1} maxLength={800} className="input min-h-12 resize-none" placeholder={t("ai.ask")} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void ask(text); } }} />
        <button className="btn btn-primary size-12 shrink-0 p-0" disabled={busy || !text.trim()} aria-label={t("ai.send")}><ArrowUp className="size-5" aria-hidden /></button>
      </form>
    </div>
  );
  if (embedded) return <div className="h-[min(44rem,78svh)] border border-line">{Body}</div>;
  return (
    <>
      <button type="button" onClick={() => { track("concierge_open"); dlg.current?.showModal(); }} className="fab no-print fixed bottom-[5.1rem] end-4 z-30 inline-flex min-h-13 items-center gap-2.5 rounded-full bg-night px-5 font-semibold text-white shadow-[0_14px_30px_-12px_rgb(11_36_54/.8)] hover:bg-navy lg:bottom-6 lg:end-6">
        <Star className="size-4 text-[#4fc79b]" /><span>{t("ai.open")}</span>
      </button>
      <dialog ref={dlg} aria-label={t("ai.title")} onClick={(e) => e.target === dlg.current && dlg.current?.close()} className="sheet ms-auto me-0 my-0 h-dvh max-h-none w-full max-w-[30rem] bg-white p-0">
        <div className="flex h-full flex-col">
          <div className="on-dark flex items-center justify-between bg-night px-5 py-3 text-white sm:px-6"><h2 className="d3">{t("ai.title")}</h2><button type="button" className="icon-btn hover:bg-white/15" aria-label={t("close")} onClick={() => dlg.current?.close()}><X className="size-5" aria-hidden /></button></div>
          <div className="min-h-0 flex-1">{Body}</div>
        </div>
      </dialog>
    </>
  );
}
