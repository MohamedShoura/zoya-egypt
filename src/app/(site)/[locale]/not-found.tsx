"use client";
import Link from "next/link";
import { useI18n } from "@/components/site/i18n";
export default function NotFound() {
  const { t, href } = useI18n();
  return <div className="wrap band min-h-[70svh]"><h1 className="d1">{t("nf.title")}</h1><p className="lead mt-5">{t("nf.text")}</p><div className="mt-8 flex flex-wrap gap-3"><Link href={href("")} className="btn btn-primary">{t("nf.home")}</Link><Link href={href("/journeys")} className="btn btn-line">{t("compare.browse")}</Link></div></div>;
}
