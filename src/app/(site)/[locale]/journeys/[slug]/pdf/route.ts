import { notFound } from "next/navigation";
import { getPlaces } from "@/lib/cards";
import { localeOf } from "@/lib/i18n";
import { journeyPdf, pdfResponse } from "@/lib/pdf";
import { getItem } from "@/lib/site";
export async function GET(_: Request, { params }: { params: Promise<{ locale: string; slug: string }> }) {
  const l = await localeOf(params), j = await getItem("journey", (await params).slug);
  if (!j) notFound();
  const places = await getPlaces(l);
  return pdfResponse(await journeyPdf(j, j.destinations.flatMap((s) => places.find((p) => p.slug === s)?.name ?? []), l), `zoya-${j.slug}-${l}.pdf`, false);
}
