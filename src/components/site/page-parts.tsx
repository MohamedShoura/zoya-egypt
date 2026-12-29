import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { getT } from "@/lib/i18n";
import type { Locale } from "@/lib/locales";
import { JsonLd } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";
import { WhatsApp } from "./whatsapp";

export type Crumb = { label: string; path?: string };
export async function Crumbs({ l, items, light = false }: { l: Locale; items: Crumb[]; light?: boolean }) {
  const t = await getT(l);
  const all: Crumb[] = [{ label: t("tab.home"), path: "" }, ...items];
  return (
    <nav aria-label={t("nav.crumbs")} className={light ? "text-white" : "text-soft"}>
      <ol className="flex flex-wrap items-center gap-x-2">
        {all.map((c, i) => <li key={i} className="flex items-center gap-2">{i > 0 && <span aria-hidden>/</span>}{c.path !== undefined && i < all.length - 1 ? <Link href={`/${l}${c.path}`} className="inline-flex min-h-9 items-center underline-offset-4 hover:underline">{c.label}</Link> : <span aria-current="page">{c.label}</span>}</li>)}
      </ol>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: all.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.label, ...(c.path !== undefined ? { item: `${SITE_URL}/${l}${c.path}` } : {}) })) }} />
    </nav>
  );
}
/** Full-width photographic opening for detail pages. */
export function PhotoHead({ image, alt, title, text, crumbs, children }: { image: string; alt: string; title: string; text?: string; crumbs?: ReactNode; children?: ReactNode }) {
  return (
    <header data-hero className="on-dark relative isolate flex min-h-[min(44rem,86svh)] flex-col justify-end overflow-hidden bg-night text-white">
      <Image src={image} alt={alt} fill sizes="100vw" preload fetchPriority="high" quality={60} className="-z-20 object-cover" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,rgb(6_22_34/.86),rgb(6_22_34/.3)_55%,rgb(6_22_34/.5))]" />
      <div className="wrap pb-12 pt-32 sm:pb-16">{crumbs}<h1 className="d1 mt-3 max-w-[13em]">{title}</h1>{text && <p className="mt-5 max-w-[36em] text-[1.15rem] leading-relaxed sm:text-[1.3rem]">{text}</p>}{children}</div>
    </header>
  );
}
/** Plain opening for tools, lists and text pages. */
export function PlainHead({ title, text, crumbs, children }: { title: string; text?: string; crumbs?: ReactNode; children?: ReactNode }) {
  return <header className="wrap pb-10 pt-8 sm:pt-12">{crumbs}<h1 className="d1 mt-4 max-w-[13em] !text-[clamp(2.5rem,6vw,5.2rem)]">{title}</h1>{text && <p className="lead mt-5">{text}</p>}{children}</header>;
}
export async function ClosingBand({ l, title, text }: { l: Locale; title: string; text: string }) {
  const t = await getT(l);
  return (
    <section className="bg-mint"><div className="wrap flex flex-col gap-8 py-16 lg:flex-row lg:items-end lg:justify-between lg:py-20"><div><h2 className="d2 max-w-[14em]">{title}</h2><p className="lead mt-4">{text}</p></div><div className="flex shrink-0 flex-wrap gap-3"><Link href={`/${l}/plan`} className="btn btn-primary">{t("cta.planMy")}</Link><WhatsApp /></div></div></section>
  );
}
export function Faq({ items }: { items: { q: string; a: string }[] }) {
  return <div className="border-t border-line">{items.map((f) => <details key={f.q} className="group border-b border-line"><summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-6 py-4 text-lg font-semibold [&::-webkit-details-marker]:hidden">{f.q}<span aria-hidden className="text-2xl font-normal text-green transition-transform group-open:rotate-45">+</span></summary><p className="max-w-[60ch] pb-6 text-soft">{f.a}</p></details>)}</div>;
}
