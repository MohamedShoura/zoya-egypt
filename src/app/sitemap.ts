import type { MetadataRoute } from "next";
import { listContent, SITE_URL, getFlags } from "@/lib/site";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const flags = await getFlags();
  const fixed = ["", "/egypt", "/world", "/destinations", "/journeys", "/experiences", "/services", "/business", "/business/request", "/plan", "/compare", "/mood", "/stories", "/about", "/contact", "/privacy", "/terms", ...(flags.concierge ? ["/concierge"] : []), ...((await listContent("offer")).length ? ["/offers"] : [])].map((p) => ({ p, d: undefined as Date | undefined }));
  const items = (await Promise.all((["destination", "journey", "experience", "service", "story"] as const).map(async (t) => (await listContent(t)).map((i) => ({ p: `/${t === "story" ? "stories" : `${t}s`}/${i.slug}`, d: i.updatedAt as Date | undefined }))))).flat();
  return [...fixed, ...items].flatMap(({ p, d }) => (["en", "ar"] as const).map((l) => ({ url: `${SITE_URL}/${l}${p}`, lastModified: d, alternates: { languages: { en: `${SITE_URL}/en${p}`, ar: `${SITE_URL}/ar${p}`, "x-default": `${SITE_URL}/en${p}` } } })));
}
