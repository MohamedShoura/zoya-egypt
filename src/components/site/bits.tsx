"use client";
import { Download, Share2 } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { useI18n } from "./i18n";
import { track, type EventName } from "./track";

export function TrackView({ name, slug }: { name: EventName; slug: string }) {
  useEffect(() => { track(name, slug); }, [name, slug]);
  return null;
}
export function Phone({ n, children, className }: { n: string; children?: ReactNode; className?: string }) {
  return <a href={`tel:${n.replace(/[^\d+]/g, "")}`} dir="ltr" className={className} onClick={() => track("phone_click")}>{children ?? n}</a>;
}
export function PdfLink({ url, slug, className = "inline-flex min-h-11 items-center gap-2 font-semibold hover:text-green" }: { url: string; slug?: string; className?: string }) {
  const { t } = useI18n();
  return <a href={url} download className={className} onClick={() => track("pdf_download", slug)}><Download className="size-5" aria-hidden />{t("p.pdf")}</a>;
}
export function Share({ title }: { title: string }) {
  const { t } = useI18n();
  const [msg, setMsg] = useState("");
  const go = async () => {
    const url = location.href.split(/[?#]/)[0];
    try {
      if (navigator.share) return await navigator.share({ title, url });
      await navigator.clipboard.writeText(url);
      setMsg(t("p.copied"));
    } catch (e) {
      if ((e as Error).name !== "AbortError") setMsg(url);
    }
  };
  return <><button type="button" onClick={go} className="inline-flex min-h-11 items-center gap-2 font-semibold hover:text-green"><Share2 className="size-5" aria-hidden />{t("p.share")}</button><span role="status" className="text-soft">{msg}</span></>;
}
export function PrintButton() {
  const { t } = useI18n();
  return <button type="button" className="btn btn-line no-print" onClick={() => window.print()}>{t("plan.print")}</button>;
}
