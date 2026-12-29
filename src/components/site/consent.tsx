"use client";
import Link from "next/link";
import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useI18n } from "./i18n";
import { CONSENT, hasConsent, track, visitSource } from "./track";

const GA = process.env.NEXT_PUBLIC_GA4_ID, GTM = process.env.NEXT_PUBLIC_GTM_ID, PIXEL = process.env.NEXT_PUBLIC_META_PIXEL_ID;
const ok = (v?: string) => (v && /^[\w-]+$/.test(v) ? v : null);

export function Consent({ nonce, saved }: { nonce?: string; saved: string }) {
  const { t, href } = useI18n();
  const path = usePathname();
  const [choice, setChoice] = useState<string | null>(null);
  const current = choice ?? saved;
  useEffect(() => { visitSource(); }, []);
  useEffect(() => { if (hasConsent()) track("page_view"); }, [path, choice]);
  const set = (v: "yes" | "no") => { document.cookie = `${CONSENT}=${v};path=/;max-age=15552000;samesite=lax`; setChoice(v); };
  const ga = ok(GA), gtm = ok(GTM), px = ok(PIXEL);
  return (
    <>
      {current === "yes" && ga && (<><Script nonce={nonce} src={`https://www.googletagmanager.com/gtag/js?id=${ga}`} /><Script nonce={nonce} id="ga4">{`window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments)};gtag('js',new Date());gtag('config','${ga}',{allow_google_signals:false})`}</Script></>)}
      {current === "yes" && gtm && <Script nonce={nonce} id="gtm">{`window.dataLayer=window.dataLayer||[];dataLayer.push({'gtm.start':Date.now(),event:'gtm.js'});var j=document.createElement('script');j.async=true;j.nonce='${nonce ?? ""}';j.src='https://www.googletagmanager.com/gtm.js?id=${gtm}';document.head.appendChild(j)`}</Script>}
      {current === "yes" && px && <Script nonce={nonce} id="pixel">{`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${px}');fbq('track','PageView')`}</Script>}
      {current === "" && (
        <section aria-label={t("consent.title")} className="no-print fixed inset-x-3 bottom-[5rem] z-30 max-w-md rounded-[4px] border border-line bg-white p-5 shadow-[0_20px_50px_-20px_rgb(11_36_54/.45)] sm:start-6 sm:end-auto lg:bottom-6">
          <p className="text-base">{t("consent.text")} <Link className="link" href={href("/privacy")}>{t("consent.more")}</Link></p>
          <div className="mt-4 flex gap-3">
            <button type="button" className="btn btn-line flex-1" onClick={() => set("no")}>{t("consent.no")}</button>
            <button type="button" className="btn btn-line flex-1" onClick={() => set("yes")}>{t("consent.yes")}</button>
          </div>
        </section>
      )}
    </>
  );
}
