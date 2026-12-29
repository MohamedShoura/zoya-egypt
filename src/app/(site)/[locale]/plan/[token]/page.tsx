import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { PdfLink, PrintButton } from "@/components/site/bits";
import { Star } from "@/components/site/marks";
import { WhatsApp } from "@/components/site/whatsapp";
import { getT, localeOf } from "@/lib/i18n";
import { fmtDate } from "@/lib/locales";
import { requestSummary } from "@/lib/summary";
type P = { params: Promise<{ locale: string; token: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { const t = await getT(await localeOf(params)); return { title: t("plan.title"), robots: { index: false, follow: false }, referrer: "no-referrer" }; }
export default async function Page({ params }: P) {
  const l = await localeOf(params), { token } = await params;
  const [t, s] = await Promise.all([getT(l), requestSummary(token, l)]);
  if (!s) notFound();
  return (
    <div className="wrap grid gap-12 py-10 lg:grid-cols-[1.2fr_1fr] lg:gap-20 lg:py-16">
      <div>
        <p role="status" className="border-s-4 border-green bg-mint p-5"><strong className="font-semibold">{t("thanks.title")}</strong> {t("thanks.text")}</p>
        <h1 className="d2 mt-10">{s.title}</h1><p className="mt-3 text-soft">{t("thanks.ref")}: <strong className="font-semibold text-ink" dir="ltr">{s.ref}</strong> · {fmtDate(s.createdAt, l)}</p>
        {s.plan.length > 0 && <><h2 className="d3 mt-12">{t("plan.outline")}</h2><ol className="mt-6 border-s border-green ps-8">{s.plan.map((p) => <li key={p.slug} className="relative pb-7 last:pb-0"><Star className="absolute -start-[2.65rem] top-1 size-5 text-green" /><h3 className="d3">{p.name}</h3><p className="font-medium">{t(p.nights === 1 ? "b.night" : "b.nightsN", { n: p.nights })}, {t("b.fromDay", { n: p.from })}</p><p className="mt-1 text-soft">{p.ideas.join(l === "ar" ? "، " : ", ")}</p></li>)}</ol></>}
        <h2 className="d3 mt-12">{t("plan.details")}</h2><dl className="facts mt-5">{s.rows.map(([a, b]) => <div key={a} className="contents"><dt>{a}</dt><dd className="whitespace-pre-line">{b}</dd></div>)}</dl>
        <p className="mt-6 text-soft">{t("b.reviewNote")}</p>
      </div>
      <aside className="no-print"><div className="arch shot aspect-[4/5] max-w-[26rem]"><Image src={s.image} alt="" fill sizes="26rem" quality={60} preload /></div>
        <h2 className="d3 mt-8">{t("plan.next")}</h2><ol className="mt-3 list-inside list-decimal space-y-2">{([1, 2, 3] as const).map((n) => <li key={n}>{t(`plan.next${n}`)}</li>)}</ol>
        <div className="mt-7 flex flex-wrap gap-3"><PdfLink url={`/${l}/plan/${token}/pdf`} className="btn btn-primary" /><WhatsApp lines={[{ label: t("thanks.ref"), value: s.ref }, { label: t("search.to"), value: s.title }]} /><PrintButton /></div></aside>
    </div>
  );
}
