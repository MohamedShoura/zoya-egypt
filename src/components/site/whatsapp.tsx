"use client";
import { MessageCircle, X } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { useI18n } from "./i18n";
import { track } from "./track";

export type WaLine = { label: string; value: string };
/** Shows the exact message before WhatsApp opens. The visitor can untick any detail or edit the text. */
export function WhatsApp({ intro, lines = [], children, className = "btn btn-line", slug, label }: { intro?: string; lines?: WaLine[]; children?: ReactNode; className?: string; slug?: string; label?: string }) {
  const { t, whatsapp } = useI18n();
  const ref = useRef<HTMLDialogElement>(null);
  const [off, setOff] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const usable = lines.filter((l) => l.value);
  const text = [intro ?? t("wa.hello"), ...usable.filter((l) => !off.includes(l.label)).map((l) => `${l.label}: ${l.value}`), note.trim()].filter(Boolean).join("\n");
  return (
    <>
      <button type="button" className={className} aria-label={label} onClick={() => ref.current?.showModal()}>
        {children ?? (<><MessageCircle className="size-5" aria-hidden />{t("cta.whatsapp")}</>)}
      </button>
      <dialog ref={ref} aria-label={t("wa.title")} onClick={(e) => e.target === ref.current && ref.current?.close()} className="sheet m-auto w-[min(32rem,calc(100vw-2rem))] rounded-[4px] bg-white p-0 text-start text-ink">
        <div className="p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <h2 className="d3">{t("wa.title")}</h2>
            <button type="button" className="icon-btn -me-2 -mt-1 hover:bg-mint" aria-label={t("close")} onClick={() => ref.current?.close()}><X className="size-5" aria-hidden /></button>
          </div>
          <p className="mt-2 text-soft">{t("wa.text")}</p>
          {usable.length > 0 && (
            <fieldset className="mt-5">
              <legend className="font-semibold">{t("wa.share")}</legend>
              {usable.map((l) => (
                <label key={l.label} className="flex min-h-11 items-center gap-3">
                  <input type="checkbox" className="size-5 shrink-0 accent-green" checked={!off.includes(l.label)} onChange={() => setOff((o) => (o.includes(l.label) ? o.filter((x) => x !== l.label) : [...o, l.label]))} />
                  <span>{l.label}: {l.value}</span>
                </label>
              ))}
            </fieldset>
          )}
          <label className="field mt-5">{t("wa.note")}<textarea className="input" rows={3} maxLength={600} value={note} onChange={(e) => setNote(e.target.value)} /></label>
          <a className="btn btn-primary mt-6 w-full" target="_blank" rel="noopener noreferrer" href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(text)}`} onClick={() => { track("whatsapp_click", slug); ref.current?.close(); }}>
            <MessageCircle className="size-5" aria-hidden />{t("wa.open")}
          </a>
        </div>
      </dialog>
    </>
  );
}
