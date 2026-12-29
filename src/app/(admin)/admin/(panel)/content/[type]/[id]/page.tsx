import type { Metadata } from "next";
import { and, asc, desc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { deleteContent } from "@/app/(admin)/actions";
import { ContentForm } from "@/components/admin/content-form";
import { ActionForm, F } from "@/components/admin/form";
import { PageHead, Panel } from "@/components/admin/ui";
import { getDb } from "@/db";
import { content, media } from "@/db/schema";
import { requireStaff } from "@/lib/auth";
import { EDITOR, type ContentType } from "@/lib/content-types";
import { TAGS } from "@/lib/tags";
export const metadata: Metadata = { title: "Edit" };
export default async function Page({ params, searchParams }: { params: Promise<{ type: string; id: string }>; searchParams: Promise<{ saved?: string }> }) {
  await requireStaff("content:write");
  const p = await params, type = p.type as ContentType, e = EDITOR[type], db = await getDb();
  if (!e) notFound();
  const [r] = p.id === "new" ? [] : await db.select().from(content).where(and(eq(content.id, p.id), eq(content.type, type)));
  if (p.id !== "new" && !r) notFound();
  const [photos, places] = await Promise.all([db.select({ path: media.path, alt: media.alt }).from(media).orderBy(desc(media.createdAt)), db.select({ slug: content.slug, data: content.data, type: content.type }).from(content).orderBy(asc(content.sort))]);
  const pick = (t?: string) => places.filter((x) => x.type === t).map((x) => ({ value: x.slug, label: ((x.data.name ?? x.data.title) as { en: string })?.en ?? x.slug }));
  return (<><PageHead title={r ? `Edit ${e.label.toLowerCase()}` : `Add ${e.label.toLowerCase()}`} text="Arabic is optional while drafting. Without it, Arabic visitors see the English text." />
    <ContentForm saved={!!(await searchParams).saved} type={type} id={r?.id ?? null} path={e.path} fields={e.fields.map((f) => ({ ...f, choices: f.kind === "slugs" ? pick(f.of) : undefined }))} photos={photos.map((m) => ({ path: m.path, alt: m.alt.en }))} tags={Object.entries(TAGS).map(([value, t]) => ({ value, label: t.en }))} initial={{ slug: r?.slug ?? "", status: r?.status ?? "draft", verification: r?.verification ?? "needs-approval", sort: r?.sort ?? places.filter((x) => x.type === type).length, data: r?.data ?? {} }} />
    {r && <Panel title="Delete" className="mt-9 max-w-xl"><p className="text-soft">Links to this page will stop working. Setting it to Draft hides it and keeps the text.</p><ActionForm action={deleteContent.bind(null, type, r.id)} label="Delete for good" danger className="mt-4"><F label="Type DELETE to confirm"><input name="confirm" autoComplete="off" className="input" /></F></ActionForm></Panel>}</>);
}
