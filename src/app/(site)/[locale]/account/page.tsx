import type { Metadata } from "next";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { accountDelete, accountLogout } from "@/app/(site)/actions";
import { AuthForm } from "@/components/site/auth-form";
import { Crumbs, PlainHead } from "@/components/site/page-parts";
import { getDb } from "@/db";
import { leads, quotations } from "@/db/schema";
import { getAccount } from "@/lib/auth";
import { getT, localeOf } from "@/lib/i18n";
import { fmtDate, pick } from "@/lib/locales";
import { getFlags, listContent } from "@/lib/site";
import { meta } from "@/lib/seo";
type P = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { const l = await localeOf(params), t = await getT(l); return meta(l, "/account", t("nav.account"), t("ac.text"), { index: false }); }
const STATUS = { new: "received", contacted: "progress", qualified: "progress", proposal: "proposal", followup: "progress", negotiation: "progress", won: "confirmed", lost: "closed" } as const;
export default async function Page({ params }: P) {
  const l = await localeOf(params);
  const [t, a, f] = await Promise.all([getT(l), getAccount(), getFlags()]);
  if (!f.accounts) notFound();
  const crumbs = <Crumbs l={l} items={[{ label: t("nav.account") }]} />;
  if (!a) return (<><PlainHead title={t("nav.account")} text={t("ac.text")} crumbs={crumbs} /><div className="wrap pb-28"><AuthForm /></div></>);
  const db = await getDb();
  // Requests are matched by account id only. An e-mail typed into a form never opens somebody else's history.
  const [mine, journeys] = await Promise.all([db.select({ id: leads.id, ref: leads.ref, token: leads.token, stage: leads.stage, createdAt: leads.createdAt, dest: leads.destinations, journey: leads.journeySlug }).from(leads).where(eq(leads.accountId, a.id)).orderBy(desc(leads.createdAt)).limit(50), listContent("journey")]);
  const quotes = await db.select({ leadId: quotations.leadId, token: quotations.token, status: quotations.status, number: quotations.number }).from(quotations).innerJoin(leads, eq(leads.id, quotations.leadId)).where(eq(leads.accountId, a.id));
  return (<><PlainHead title={t("ac.hello", { x: a.name })} text={a.email} crumbs={crumbs} />
    <div className="wrap pb-28"><h2 className="d3">{t("ac.requests")}</h2>
      {mine.length ? <ul className="mt-5">{mine.map((r) => { const j = journeys.find((x) => x.slug === r.journey); return <li key={r.id} className="flex flex-wrap items-center gap-x-8 gap-y-2 border-t border-line py-5 last:border-b"><div className="me-auto"><p className="text-lg font-semibold">{j ? pick(j.title, l) : t("plan.request")} <span className="font-normal text-soft" dir="ltr">{r.ref}</span></p><p className="text-soft">{fmtDate(r.createdAt, l)} · {t(`ac.${STATUS[r.stage as keyof typeof STATUS] ?? "progress"}`)}</p></div>{quotes.filter((q) => q.leadId === r.id && q.status !== "draft").map((q) => <Link key={q.token} className="btn btn-primary" href={`/${l}/quote/${q.token}`}>{t("ac.quote")}</Link>)}<Link className="link inline-flex min-h-11 items-center" href={`/${l}/plan/${r.token}`}>{t("thanks.open")}</Link></li>; })}</ul> : <p className="mt-3 text-soft">{t("ac.none")} <Link className="link" href={`/${l}/plan`}>{t("cta.plan")}</Link></p>}
      <div className="mt-12 flex flex-wrap items-center gap-3"><Link href={`/${l}/favorites`} className="btn btn-line">{t("shelf.title")}</Link><form action={accountLogout}><button className="btn btn-line">{t("ac.logout")}</button></form></div>
      <details className="mt-14 max-w-xl"><summary className="link inline-flex min-h-11 items-center">{t("ac.delete")}</summary><p className="mt-2 text-soft">{t("ac.deleteText")}</p><form action={accountDelete}><button className="btn mt-4 bg-alert text-white">{t("ac.deleteGo")}</button></form></details></div></>);
}
