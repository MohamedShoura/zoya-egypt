import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { saveTranslations } from "@/app/(admin)/actions";
import { ActionForm } from "@/components/admin/form";
import { PageHead, Panel, Tabs } from "@/components/admin/ui";
import { getDb } from "@/db";
import { settings } from "@/db/schema";
import { UI, type Key } from "@/dict/ui";
import { requireStaff } from "@/lib/auth";
import { can } from "@/lib/permissions";
export const metadata: Metadata = { title: "Translations" };
const GROUPS: Record<string, [string, string[]]> = { nav: ["Menu and footer", ["nav", "tab", "menu", "foot", "cta", "news"]], home: ["Homepage", ["home", "why", "trav", "sent", "scene", "hero"]], search: ["Search and maps", ["search", "map", "budget"]], places: ["Places and journeys", ["dest", "place", "egypt", "world", "j", "p", "price", "duration", "exp"]], planner: ["Trip planner", ["b", "city", "hotel", "meals", "extra", "plan", "mood"]], business: ["Business", ["biz", "co", "svc"]], forms: ["Forms and messages", ["form", "err", "thanks", "wa", "consent", "q"]], other: ["Other pages", []] };
export default async function Page({ searchParams }: { searchParams: Promise<{ g?: string }> }) {
  const me = await requireStaff("content:read"), asked = (await searchParams).g ?? "nav", g = asked in GROUPS ? asked : "nav";
  const [r] = await (await getDb()).select().from(settings).where(eq(settings.key, "translations")), over = (r?.value ?? {}) as Record<string, { en?: string; ar?: string }>;
  const known = new Set(Object.values(GROUPS).flatMap((x) => x[1])), ns = (k: string) => k.split(".")[0], keys = (Object.keys(UI) as Key[]).filter((k) => (g === "other" ? !known.has(ns(k)) : GROUPS[g][1].includes(ns(k))));
  return (<><PageHead title="Translations" text="Interface text. Clear a box to go back to the original. Keep parts in braces, such as {n}. Page content is edited under each content type." /><Tabs on={g} items={Object.entries(GROUPS).map(([k, v]) => ({ key: k, label: v[0], href: `/admin/translations?g=${k}` }))} />
    <Panel><ActionForm key={g} action={can(me.role, "content:write") ? saveTranslations : async () => { "use server"; return { error: "Your role can't edit text." }; }}><div className="space-y-3">{keys.map((k) => <div key={k} className="grid gap-3 border-b border-line pb-3 lg:grid-cols-2">{(["en", "ar"] as const).map((l) => <textarea key={l} rows={UI[k].en.length > 70 ? 3 : 1} name={`${l}:${k}`} dir={l === "ar" ? "rtl" : "ltr"} lang={l} aria-label={`${UI[k].en} (${l === "en" ? "English" : "Arabic"})`} defaultValue={over[k]?.[l] ?? UI[k][l]} className={`input min-h-11 ${over[k]?.[l] ? "border-green bg-mint" : ""}`} />)}</div>)}</div></ActionForm></Panel></>);
}
