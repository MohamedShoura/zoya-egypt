import Link from "next/link";
import { subscribe } from "@/app/(site)/actions";
import { getT } from "@/lib/i18n";
import type { Locale } from "@/lib/locales";
import { getSettings } from "@/lib/site";
import { Phone } from "./bits";
import type { MenuItem } from "./header";
import { Newsletter } from "./lead-form";
import { Logo } from "./marks";
import { WhatsApp } from "./whatsapp";

const Col = ({ title, links }: { title: string; links: { href: string; label: string }[] }) => <div><h2 className="font-semibold">{title}</h2><ul className="mt-2">{links.map((x) => <li key={x.href}><Link href={x.href} className="inline-flex min-h-10 items-center text-[#d5e4ea] underline-offset-4 hover:text-white hover:underline">{x.label}</Link></li>)}</ul></div>;
export async function Footer({ l, menu }: { l: Locale; menu: MenuItem[] }) {
  const [t, s] = await Promise.all([getT(l), getSettings()]);
  const c = s.contact;
  const h = (p: string) => `/${l}${p}`;
  const svc = menu.filter((m) => m.key === "services" || m.key === "business").flatMap((m) => m.groups?.flatMap((g) => g.links) ?? []).slice(0, 9);
  return (
    <footer className="on-dark bg-night text-white">
      <div className="wrap pb-10 pt-20">
        <div className="grid gap-12 lg:grid-cols-[1.25fr_2fr] lg:gap-20">
          <div>
            <Logo className="h-16 w-auto" />
            <address className="mt-8 not-italic leading-relaxed text-[#d5e4ea]"><a className="hover:underline" target="_blank" rel="noopener noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(c.addressEn)}`}>{l === "ar" ? c.addressAr : c.addressEn}</a></address>
            <ul className="mt-4"><li><Phone n={c.phone1} className="inline-flex min-h-10 items-center hover:underline" /></li><li><Phone n={c.phone2} className="inline-flex min-h-10 items-center hover:underline" /></li><li><a href={`mailto:${c.email}`} className="inline-flex min-h-10 items-center hover:underline">{c.email}</a></li></ul>
            <div className="mt-4"><WhatsApp /></div>
          </div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3">
            <Col title={t("foot.explore")} links={[...menu.filter((m) => ["egypt", "world", "journeys", "stories"].includes(m.key)), { href: h("/destinations"), label: t("menu.map") }, { href: h("/mood"), label: t("mood.start") }, { href: h("/plan"), label: t("cta.plan") }]} />
            <Col title={t("nav.services")} links={svc} />
            <Col title="ZOYA" links={[{ href: h("/about"), label: t("nav.about") }, { href: h("/contact"), label: t("nav.contact") }, { href: h("/account"), label: t("nav.account") }, { href: h("/favorites"), label: t("shelf.title") }, { href: h("/privacy"), label: t("foot.privacy") }, { href: h("/terms"), label: t("foot.terms") }, { href: h("/photo-credits"), label: t("foot.credits") }]} />
            <div className="col-span-2 max-w-md sm:col-span-3"><Newsletter action={subscribe} /></div>
          </div>
        </div>
        <div className="mt-14 flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-t border-white/25 pt-6 text-[#d5e4ea]">
          <p>© {new Date().getFullYear()} ZOYA Egypt{c.licence && <> · {t("foot.licence")} {c.licence}</>}</p>
          <ul className="flex gap-6">{([["Facebook", s.social.facebook], ["Instagram", s.social.instagram], ["LinkedIn", s.social.linkedin]] as const).filter((x) => x[1]).map(([n, u]) => <li key={n}><a href={u} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center hover:text-white hover:underline">{n}</a></li>)}</ul>
        </div>
      </div>
    </footer>
  );
}
