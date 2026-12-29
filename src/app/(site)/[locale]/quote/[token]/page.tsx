import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PdfLink } from "@/components/site/bits";
import { QuoteDecision } from "@/components/site/quote-decision";
import { WhatsApp } from "@/components/site/whatsapp";
import { getT, localeOf } from "@/lib/i18n";
import { fmtDate, fmtMoney, fmtNumber } from "@/lib/locales";
import { publicQuote } from "@/lib/quotes";
type P = { params: Promise<{ locale: string; token: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { const t = await getT(await localeOf(params)); return { title: t("q.title"), robots: { index: false, follow: false }, referrer: "no-referrer" }; }
const Text = ({ h, x }: { h: string; x: string }) => (x ? <section className="mt-8"><h2 className="d3">{h}</h2><p className="mt-2 whitespace-pre-line text-soft">{x}</p></section> : null);
export default async function Page({ params }: P) {
  const l = await localeOf(params), { token } = await params;
  const [t, q] = await Promise.all([getT(l), publicQuote(token)]);
  if (!q) notFound();
  const m = (n: number) => fmtMoney(n, q.currency, l);
  return (
    <div className="wrap max-w-5xl py-10 pb-28 sm:py-16">
      <p className="text-soft">{t("q.title")} <span dir="ltr">{q.number}</span></p><h1 className="d2 mt-1">{q.title}</h1><p className="mt-3">{t("q.for", { x: q.customer })} · {t("q.valid", { x: fmtDate(q.validUntil, l) })}</p>
      <div className="mt-9 overflow-x-auto"><table className="w-full text-start"><thead><tr className="border-b-2 border-ink">{[t("q.item"), t("q.qty"), t("q.price"), t("q.total")].map((h, i) => <th key={h} scope="col" className={`py-3 pe-4 font-semibold ${i ? "text-end" : "text-start"}`}>{h}</th>)}</tr></thead><tbody>{q.lines.map((x, i) => <tr key={i} className="border-b border-line"><td className="py-3.5 pe-4">{x.description}</td><td className="py-3.5 pe-4 text-end">{fmtNumber(x.qty, l)}</td><td className="whitespace-nowrap py-3.5 pe-4 text-end">{m(x.price)}</td><td className="whitespace-nowrap py-3.5 pe-4 text-end font-medium">{m(x.qty * x.price)}</td></tr>)}</tbody><tfoot><tr><th scope="row" colSpan={3} className="py-5 pe-4 text-end text-lg font-semibold">{t("q.total")}</th><td className="d3 whitespace-nowrap py-5 pe-4 text-end">{m(q.total)}</td></tr></tfoot></table></div>
      <Text h={t("p.included")} x={q.included} /><Text h={t("p.excluded")} x={q.excluded} /><Text h={t("q.terms")} x={q.terms} />
      <div className="mt-10 border-t-4 border-green bg-mist p-6 sm:p-8"><QuoteDecision token={token} status={q.expired && q.status === "sent" ? "expired" : q.status} /></div>
      <div className="mt-6 flex flex-wrap gap-3"><PdfLink url={`/${l}/quote/${token}/pdf`} className="btn btn-line" /><WhatsApp lines={[{ label: t("q.title"), value: q.number }]}>{t("q.ask")}</WhatsApp></div>
    </div>
  );
}
