"use client";
/** Conversion events. Only names, page paths and content slugs leave the browser: never names, contacts or free text. */
export type EventName = "page_view" | "whatsapp_click" | "phone_click" | "package_view" | "package_compare" | "quote_request" | "form_submit" | "builder_start" | "builder_complete" | "corporate_inquiry" | "pdf_download" | "mood_complete" | "concierge_open" | "favorite_add";
type W = Window & { gtag?: (...a: unknown[]) => void; fbq?: (...a: unknown[]) => void; dataLayer?: unknown[] };

export const CONSENT = "zoya_consent";
export const hasConsent = () => document.cookie.includes(`${CONSENT}=yes`);

/** Where this visit came from: campaign tag first, then the referring site. */
export function visitSource() {
  try {
    const saved = sessionStorage.getItem("zoya_src");
    if (saved) return saved;
    const utm = new URLSearchParams(location.search).get("utm_source");
    const ref = document.referrer ? new URL(document.referrer).hostname : "";
    const src = (utm || (ref && ref !== location.hostname ? ref.replace(/^www\./, "").split(".")[0] : "") || "direct").toLowerCase().replace(/[^\w-]/g, "").slice(0, 30);
    sessionStorage.setItem("zoya_src", src);
    return src;
  } catch {
    return "direct";
  }
}
export function track(name: EventName, slug?: string) {
  if (!hasConsent()) return;
  let visit = "";
  try {
    visit = sessionStorage.getItem("zoya_visit") ?? "";
    if (!visit) sessionStorage.setItem("zoya_visit", (visit = crypto.randomUUID()));
  } catch {}
  const body = JSON.stringify({ name, path: location.pathname.replace(/\/plan\/.+/, "/plan/request"), slug, locale: document.documentElement.lang, source: visitSource(), visit });
  navigator.sendBeacon?.("/api/events", new Blob([body], { type: "application/json" }));
  const w = window as W;
  w.gtag?.("event", name, { item: slug });
  if (!w.gtag) w.dataLayer?.push({ event: name, item: slug });
  w.fbq?.("trackCustom", name, { item: slug });
}
