"use client";
import { useEffect } from "react";
import { useI18n } from "@/components/site/i18n";
import { WhatsApp } from "@/components/site/whatsapp";
export default function ErrorPage({ error, reset }: { error: Error; reset: () => void }) {
  const { t } = useI18n();
  useEffect(() => console.error(error), [error]);
  return <div className="wrap band min-h-[70svh]"><h1 className="d2">{t("er.title")}</h1><p className="lead mt-4">{t("er.text")}</p><div className="mt-8 flex flex-wrap gap-3"><button type="button" className="btn btn-primary" onClick={reset}>{t("er.retry")}</button><WhatsApp /></div></div>;
}
