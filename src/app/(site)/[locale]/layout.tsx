import type { Metadata, Viewport } from "next";
import { Figtree, Italiana } from "next/font/google";
import { headers } from "next/headers";
import type { ReactNode } from "react";
import { preload } from "react-dom";
import { Concierge } from "@/components/site/concierge";
import { Consent } from "@/components/site/consent";
import { Footer } from "@/components/site/footer";
import { Header } from "@/components/site/header";
import { I18n } from "@/components/site/i18n";
import { LogoDefs } from "@/components/site/marks";
import { MobileNav } from "@/components/site/mobile-nav";
import { CompareTray, Shelf } from "@/components/site/shelf";
import { isPreview } from "@/db";
import { getAccount } from "@/lib/auth";
import { getDict, getT, localeOf } from "@/lib/i18n";
import { dirOf } from "@/lib/locales";
import { buildMenu } from "@/lib/menu";
import { JsonLd } from "@/lib/seo";
import { digits } from "@/lib/settings";
import { getFlags, getSettings, SITE_URL } from "@/lib/site";
import "../../globals.css";

const body = Figtree({ subsets: ["latin"], variable: "--f-body", display: "swap" });
const display = Italiana({ subsets: ["latin"], weight: "400", variable: "--f-display", display: "swap" });

/** First on the page so nobody mistakes the preview for a working request form. */
const PreviewNote = ({ text }: { text: string }) => <p role="note" className="no-print bg-[#fff3d1] px-4 py-1 text-center text-[.85rem] font-semibold text-ink">{text}</p>;

export const dynamic = "force-dynamic";
export const viewport: Viewport = { themeColor: "#0b2436" };
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const l = await localeOf(params);
  const { seo } = await getSettings();
  return { metadataBase: new URL(SITE_URL), title: { default: l === "ar" ? seo.titleAr : seo.titleEn, template: l === "ar" ? "%s | زويا مصر" : "%s | ZOYA Egypt" }, description: l === "ar" ? seo.descriptionAr : seo.descriptionEn };
}

export default async function Layout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const l = await localeOf(params);
  const [dict, t, s, flags, menu, account, h] = await Promise.all([getDict(l), getT(l), getSettings(), getFlags(), buildMenu(l), getAccount(), headers()]);
  if (l === "ar") for (const f of ["plex-ar-400", "plex-ar-600", "alexandria-ar-300"]) preload(`/fonts/${f}.woff2`, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  return (
    <html data-scroll-behavior="smooth" lang={l} dir={dirOf(l)} className={`${body.variable} ${display.variable}`}>
      <body>
        <LogoDefs />
        <a href="#main" className="btn btn-primary fixed start-4 top-3 z-50 -translate-y-24 focus:translate-y-0">{t("nav.skip")}</a>
        <I18n value={{ locale: l, dict, whatsapp: digits(s.contact.whatsapp), tracking: true }}>
          <Shelf account={account?.favorites ?? null}>
            {isPreview() && <PreviewNote text={t("preview.note")} />}
            <Header items={menu} />
            <main id="main" tabIndex={-1} className="outline-none">{children}</main>
            <Footer l={l} menu={menu} />
            <CompareTray />
            {flags.concierge && <Concierge />}
            <MobileNav />
          </Shelf>
          <Consent nonce={h.get("x-nonce") ?? undefined} saved={h.get("cookie")?.match(/zoya_consent=(yes|no)/)?.[1] ?? ""} />
        </I18n>
        <JsonLd data={{ "@context": "https://schema.org", "@type": "TravelAgency", "@id": `${SITE_URL}/#org`, name: "ZOYA Egypt", url: SITE_URL, logo: `${SITE_URL}/icon.svg`, email: s.contact.email, telephone: s.contact.phone1, address: { "@type": "PostalAddress", streetAddress: "35 Obour Buildings, Salah Salem Avenue", addressLocality: "Cairo", postalCode: "11811", addressCountry: "EG" }, sameAs: Object.values(s.social).filter(Boolean) }} />
      </body>
    </html>
  );
}
