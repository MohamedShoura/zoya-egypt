import { notFound } from "next/navigation";
import { localeOf } from "@/lib/i18n";
import { pdfResponse, planPdf } from "@/lib/pdf";
import { requestSummary } from "@/lib/summary";
export async function GET(_: Request, { params }: { params: Promise<{ locale: string; token: string }> }) {
  const l = await localeOf(params), s = await requestSummary((await params).token, l);
  if (!s) notFound();
  return pdfResponse(await planPdf(s, l), `zoya-${s.ref}.pdf`);
}
