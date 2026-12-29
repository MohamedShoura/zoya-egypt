import type { Metadata } from "next";
import { saveSettings } from "@/app/(admin)/actions";
import { ActionForm, F } from "@/components/admin/form";
import { PageHead, Panel } from "@/components/admin/ui";
import { requireStaff } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { getSettings } from "@/lib/site";
export const metadata: Metadata = { title: "Site settings" };
const TITLE = { contact: "Contact details", social: "Social media", home: "Homepage", navigation: "Main menu", seo: "Search engines" } as const;
const LABEL: Record<string, string> = { phone1: "Main phone", phone2: "Second phone", whatsapp: "WhatsApp number", email: "Email", addressEn: "Address, English", addressAr: "Address, Arabic", licence: "Tourism licence number", heroTitleEn: "Headline, English", heroTitleAr: "Headline, Arabic", heroTextEn: "Supporting text, English", heroTextAr: "Supporting text, Arabic", closingTitleEn: "Closing headline, English", closingTitleAr: "Closing headline, Arabic", showEgypt: "Egypt", showWorld: "The world", showJourneys: "Journeys", showExperiences: "Ways to travel", showServices: "Services", showBusiness: "For business", showStories: "Travel notes", showAbout: "About ZOYA", titleEn: "Site title, English", titleAr: "Site title, Arabic", descriptionEn: "Description, English", descriptionAr: "Description, Arabic", allowIndexing: "Let search engines list this site", facebook: "Facebook", instagram: "Instagram", linkedin: "LinkedIn" };
const HINT: Record<string, string> = { licence: "Shown in the footer once filled in.", allowIndexing: "Leave off until the new site replaces the current one. Administrators only." };
export default async function Page() {
  const me = await requireStaff("content:write"), s = await getSettings(), full = can(me.role, "settings:write");
  return (<><PageHead title="Site settings" text="Changes go live as soon as you save." /><div className="grid gap-6 xl:grid-cols-2">{(Object.keys(TITLE) as (keyof typeof TITLE)[]).filter((k) => full || !["contact", "social"].includes(k)).map((k) => <Panel key={k} title={TITLE[k]}><ActionForm action={saveSettings.bind(null, k)} className="grid gap-4">{Object.entries(s[k]).filter(([n]) => full || n !== "allowIndexing").map(([n, v]) => typeof v === "boolean" ? <label key={n} className="flex min-h-11 items-start gap-3"><input type="checkbox" name={n} defaultChecked={v} className="mt-1 size-5 accent-green" /><span>{LABEL[n] ?? n}{HINT[n] && <span className="hint block">{HINT[n]}</span>}</span></label> : <F key={n} label={LABEL[n] ?? n} hint={HINT[n]}>{String(v).length > 70 ? <textarea name={n} defaultValue={v} dir="auto" className="input min-h-24" /> : <input name={n} defaultValue={v} dir={n.endsWith("Ar") ? "rtl" : "ltr"} className="input min-h-11" />}</F>)}</ActionForm></Panel>)}</div></>);
}
