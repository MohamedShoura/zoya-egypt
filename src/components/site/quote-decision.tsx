"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Key } from "@/dict/ui";
import { quoteDecision } from "@/app/(site)/actions";
import { useI18n } from "./i18n";
export function QuoteDecision({ token, status }: { token: string; status: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const [busy, setBusy] = useState(false), [bad, setBad] = useState(false), [ask, setAsk] = useState<"approved" | "declined" | null>(null);
  if (status !== "sent") return <div role="status"><h2 className="d3">{t(`q.${status}` as Key)}</h2><p className="mt-2 text-soft">{t(`q.${status}Text` as Key)}</p></div>;
  const go = async () => { setBusy(true); setBad(false); try { if (!(await quoteDecision(token, ask!)).ok) setBad(true); router.refresh(); } catch { setBad(true); } setBusy(false); };
  return (
    <div><h2 className="d3">{t("q.decide")}</h2><p className="mt-2 text-soft">{t("q.decideText")}</p>
      {ask ? <div className="mt-5"><p className="font-semibold">{t(ask === "approved" ? "q.sureYes" : "q.sureNo")}</p><div className="mt-3 flex gap-3"><button type="button" className="btn btn-primary" disabled={busy} onClick={go}>{t(busy ? "form.sending" : "q.confirm")}</button><button type="button" className="btn btn-line" onClick={() => setAsk(null)}>{t("b.back")}</button></div></div> : <div className="mt-5 flex flex-wrap gap-3"><button type="button" className="btn btn-primary" onClick={() => setAsk("approved")}>{t("q.approve")}</button><button type="button" className="btn btn-line" onClick={() => setAsk("declined")}>{t("q.decline")}</button></div>}
      {bad && <p role="alert" className="error mt-3">{t("err.server")}</p>}</div>
  );
}
