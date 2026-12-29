import type { Metadata } from "next";
import { asc } from "drizzle-orm";
import { saveFlag } from "@/app/(admin)/actions";
import { ActionForm, F } from "@/components/admin/form";
import { Badge, PageHead } from "@/components/admin/ui";
import { getDb } from "@/db";
import { flags } from "@/db/schema";
import { requireStaff } from "@/lib/auth";
import { can } from "@/lib/permissions";
export const metadata: Metadata = { title: "Service activation" };
const FROM: Record<string, string> = { website: "Seen on zoyaeg.com", profile: "In the company profile", platform: "Part of this website", unconfirmed: "Not confirmed by ZOYA" };
export default async function Page() {
  const me = await requireStaff("content:read"), rows = await (await getDb()).select().from(flags).orderBy(asc(flags.label)), write = can(me.role, "flags:write");
  return (<><PageHead title="Service activation" text="A service appears on the site only when its switch is on and its page is published. Turn on what ZOYA really provides." /><ul className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">{rows.map((f) => <li key={f.key} className="border border-line bg-white p-5"><div className="flex items-start justify-between gap-3"><h2 className="text-lg font-semibold">{f.label}</h2><Badge s={f.enabled ? "on" : "off"}>{f.enabled ? "On" : "Off"}</Badge></div><p className="mt-1 text-soft">{FROM[f.evidence] ?? f.evidence}</p>{write ? <ActionForm action={saveFlag.bind(null, f.key)} className="mt-3 grid gap-3"><label className="flex min-h-11 items-center gap-3"><input type="checkbox" name="enabled" defaultChecked={f.enabled} className="size-5 accent-green" />Show on the website</label><F label="Who confirmed it, and when"><textarea name="note" defaultValue={f.note} className="input min-h-20" /></F></ActionForm> : <p className="mt-3">{f.note}</p>}</li>)}</ul></>);
}
