import type { Metadata } from "next";
import { desc } from "drizzle-orm";
import Image from "next/image";
import { saveMedia, uploadMedia } from "@/app/(admin)/actions";
import { ActionForm, F } from "@/components/admin/form";
import { PageHead, Panel } from "@/components/admin/ui";
import { getDb } from "@/db";
import { media } from "@/db/schema";
import { requireStaff } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { UPLOAD_URL } from "@/lib/uploads";
export const metadata: Metadata = { title: "Photos" };
export default async function Page() {
  const me = await requireStaff("content:read"), rows = await (await getDb()).select().from(media).orderBy(desc(media.createdAt)), write = can(me.role, "content:write");
  const fields = (m?: typeof rows[number]) => <><F label="Description, English"><input name="altEn" defaultValue={m?.alt.en} required className="input min-h-11" /></F><F label="Description, Arabic"><input name="altAr" dir="rtl" defaultValue={m?.alt.ar} className="input min-h-11" /></F><F label="Photographer or owner"><input name="credit" defaultValue={m?.credit} required className="input min-h-11" /></F><F label="Licence or permission"><input name="license" defaultValue={m?.license} required className="input min-h-11" /></F></>;
  return (<><PageHead title="Photos" text="Only photos ZOYA owns or has permission to use. Location data inside the file is removed on upload." />
    {write && <Panel title="Add a photo" className="mb-8"><ActionForm action={uploadMedia} label="Upload" className="grid gap-4 sm:grid-cols-2"><div className="sm:col-span-2"><F label="File" hint="JPG, PNG or WebP, up to 7.5 MB"><input type="file" name="file" accept="image/jpeg,image/png,image/webp" required className="input" /></F></div>{fields()}</ActionForm></Panel>}
    <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">{rows.map((m) => <li key={m.id} className="border border-line bg-white"><div className="shot aspect-[3/2]"><Image src={m.path} alt={m.alt.en} fill sizes="20rem" quality={60} /></div><div className="p-4"><p className="font-medium">{m.alt.en}</p><p className="text-[.9rem] text-soft">{m.credit}, {m.license}</p>{write && <details className="mt-2"><summary className="link inline-flex min-h-11 items-center">Edit</summary><ActionForm action={saveMedia.bind(null, m.id)} className="grid gap-3">{fields(m)}</ActionForm>{m.path.startsWith(UPLOAD_URL) && <ActionForm action={saveMedia.bind(null, m.id)} label="Delete photo" danger><input type="hidden" name="do" value="delete" /></ActionForm>}</details>}</div></li>)}</ul></>);
}
