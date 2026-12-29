import { notFound } from "next/navigation";
import { localeOf } from "@/lib/i18n";
import { pdfResponse, quotePdf } from "@/lib/pdf";
import { publicQuote } from "@/lib/quotes";
export async function GET(_: Request, { params }: { params: Promise<{ locale: string; token: string }> }) {
  const l = await localeOf(params), q = await publicQuote((await params).token);
  if (!q) notFound();
  return pdfResponse(await quotePdf(q, l), `zoya-${q.number}.pdf`);
}
