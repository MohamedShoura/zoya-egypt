import type { Metadata } from "next";
import { asc, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, PageHead, Table, when } from "@/components/admin/ui";
import { getDb } from "@/db";
import { content } from "@/db/schema";
import { requireStaff } from "@/lib/auth";
import { EDITOR, type ContentType } from "@/lib/content-types";
import { label, VERIFICATION } from "@/lib/crm";
import { can } from "@/lib/permissions";
import { getFlags } from "@/lib/site";
type P = { params: Promise<{ type: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { return { title: EDITOR[(await params).type as ContentType]?.plural }; }
export default async function Page({ params }: P) {
  const me = await requireStaff("content:read"), type = (await params).type as ContentType, e = EDITOR[type];
  if (!e) notFound();
  const [rows, flags] = await Promise.all([(await getDb()).select().from(content).where(eq(content.type, type)).orderBy(asc(content.sort)), getFlags()]);
  const title = (d: Record<string, unknown>) => { const t = d[e.title] as string | { en: string }; return typeof t === "string" ? t : t?.en; };
  return (<><PageHead title={e.plural}>{can(me.role, "content:write") && <Link className="btn btn-primary min-h-11" href={`/admin/content/${type}/new`}>Add {e.label.toLowerCase()}</Link>}</PageHead><Table head={["Title", "Address", "Status", "Fact check", "Updated"]} empty={type === "testimonial" ? "No testimonials yet. Add one when a customer has given written permission; until then the homepage section stays hidden." : `Nothing here yet. Add the first ${e.label.toLowerCase()}.`} rows={rows.map((r) => ({ key: r.id, cells: [<Link key="a" className="link" href={`/admin/content/${type}/${r.id}`}>{title(r.data) || r.slug}</Link>, <span key="s" className="text-soft">{r.slug}</span>, <span key="b"><Badge s={r.status}>{r.status === "published" ? "Published" : "Draft"}</Badge>{type === "service" && r.status === "published" && !flags[String(r.data.flag)] && <span className="ms-2 text-soft">switched off</span>}</span>, <Badge key="v" s={r.verification}>{label(VERIFICATION, r.verification)}</Badge>, when(r.updatedAt)] }))} /></>);
}
