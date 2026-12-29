import "server-only";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { LOCALES, type Locale } from "./locales";
import { getSettings, SITE_URL } from "./site";

export async function meta(l: Locale, path: string, title: string, description: string, o: { image?: string; index?: boolean; absolute?: boolean; type?: "website" | "article" } = {}): Promise<Metadata> {
  const { seo } = await getSettings();
  const url = `${SITE_URL}/${l}${path}`;
  const image = o.image ?? "/media/giza.jpg";
  const desc = description.length > 165 ? `${description.slice(0, 160).replace(/\s+\S*$/, "")}…` : description;
  return {
    title: o.absolute ? { absolute: title } : title,
    description: desc,
    alternates: { canonical: url, languages: { ...Object.fromEntries(LOCALES.map((x) => [x, `${SITE_URL}/${x}${path}`])), "x-default": `${SITE_URL}/en${path}` } },
    openGraph: { type: o.type ?? "website", url, title, description: desc, siteName: "ZOYA Egypt", locale: l === "ar" ? "ar_EG" : "en_GB", images: [{ url: `${SITE_URL}/_next/image?url=${encodeURIComponent(image)}&w=1080&q=75`, width: 1080 }] },
    twitter: { card: "summary_large_image" },
    robots: seo.allowIndexing && o.index !== false ? { index: true, follow: true } : { index: false, follow: o.index !== false },
  };
}
export async function JsonLd({ data }: { data: object }) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return <script type="application/ld+json" nonce={nonce} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
