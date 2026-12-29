"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Heart, Menu, UserRound, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useI18n } from "./i18n";
import { Logo } from "./marks";
import { useShelf } from "./shelf";

export type MenuGroup = { title?: string; links: { href: string; label: string; note?: string }[] };
export type MenuItem = { key: string; label: string; href: string; groups?: MenuGroup[]; photo?: { src: string; alt: string; caption: string; href: string } };

export function Header({ items }: { items: MenuItem[] }) {
  const { t, href, locale } = useI18n();
  const { saved, ready } = useShelf();
  const path = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sheet = useRef<HTMLDialogElement>(null);
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    const f = () => setScrolled(window.scrollY > 40);
    f();
    window.addEventListener("scroll", f, { passive: true });
    return () => window.removeEventListener("scroll", f);
  }, []);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      root.current?.querySelector<HTMLButtonElement>(`[data-menu="${open}"]`)?.focus();
      setOpen(null);
    };
    const away = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(null);
    document.addEventListener("keydown", key);
    document.addEventListener("pointerdown", away);
    return () => { document.removeEventListener("keydown", key); document.removeEventListener("pointerdown", away); };
  }, [open]);
  const hover = (k: string | null, ms: number) => { if (timer.current) clearTimeout(timer.current); timer.current = setTimeout(() => setOpen(k), ms); };
  const other = locale === "en" ? "ar" : "en";
  const swap = path.replace(/^\/(en|ar)/, `/${other}`);
  const remember = () => { document.cookie = `zoya_locale=${other};path=/;max-age=31536000;samesite=lax`; };
  const langLink = (cls: string) => <a href={swap} hrefLang={other} lang={other} onClick={remember} className={cls}>{other === "ar" ? "العربية" : "English"}</a>;
  const active = items.find((i) => i.key === open);

  return (
    <header ref={root} className="hdr sticky top-0 z-40" data-solid={scrolled || open ? "" : undefined} onMouseLeave={() => open && hover(null, 220)}>
      <div className="wrap flex h-20 items-center gap-4 2xl:gap-6">
        <Link href={href("")} className="shrink-0" aria-label={t("nav.homeLabel")}><Logo className="h-8 w-auto sm:h-9" /></Link>
        <nav aria-label={t("nav.main")} className="mx-auto hidden xl:block">
          <ul className="flex items-center">
            {items.map((i) => (
              <li key={i.key} className={i.key === "about" ? "hidden min-[1400px]:block" : ""}>
                {i.groups ? (
                  <button type="button" data-menu={i.key} aria-expanded={open === i.key} aria-controls="mega" className="flex min-h-11 items-center gap-1 whitespace-nowrap px-2 font-medium min-[1400px]:px-2.5 2xl:px-4" onClick={() => { if (timer.current) clearTimeout(timer.current); setOpen(open === i.key ? null : i.key); }} onMouseEnter={() => hover(i.key, open ? 60 : 160)}>
                    {i.label}<ChevronDown className={`size-4 transition-transform ${open === i.key ? "rotate-180" : ""}`} aria-hidden />
                  </button>
                ) : (
                  <Link href={i.href} onMouseEnter={() => hover(null, 80)} className="flex min-h-11 items-center whitespace-nowrap px-2 font-medium min-[1400px]:px-2.5 2xl:px-4" aria-current={path === i.href ? "page" : undefined}>{i.label}</Link>
                )}
              </li>
            ))}
          </ul>
        </nav>
        <div className="ms-auto flex items-center gap-1 xl:ms-0">
          {langLink("flex min-h-11 items-center px-3 font-medium")}
          <Link href={href("/favorites")} className="icon-btn relative hidden sm:inline-grid" aria-label={t("shelf.title")}>
            <Heart className="size-5" aria-hidden />
            {ready && saved.length > 0 && <span className="absolute end-0.5 top-0.5 grid size-5 place-items-center rounded-full bg-green text-xs font-semibold text-white">{saved.length}</span>}
          </Link>
          <Link href={href("/account")} className="icon-btn hidden sm:inline-grid" aria-label={t("nav.account")}><UserRound className="size-5" aria-hidden /></Link>
          <Link href={href("/plan")} className="btn btn-primary ms-2 hidden shrink-0 whitespace-nowrap md:inline-flex">{t("cta.plan")}</Link>
          <button type="button" className="icon-btn xl:hidden" aria-label={t("nav.open")} onClick={() => sheet.current?.showModal()}><Menu className="size-6" aria-hidden /></button>
        </div>
      </div>

      <div id="mega" hidden={!active} className="absolute inset-x-0 top-full hidden border-b border-line bg-white text-ink shadow-[0_24px_40px_-24px_rgb(11_36_54/.25)] lg:block lg:[&[hidden]]:hidden" onMouseEnter={() => timer.current && clearTimeout(timer.current)}>
        {active && (
          <div className="wrap grid grid-cols-[1fr_20rem] gap-12 py-10 xl:grid-cols-[1fr_24rem]">
            <div>
              <div className="grid grid-cols-3 gap-x-8 gap-y-8">
                {active.groups!.map((g, k) => (
                  <div key={k} className={active.groups!.length === 1 ? "col-span-3" : ""}>
                    {g.title && <p className="mb-2 font-semibold text-green">{g.title}</p>}
                    <ul className={active.groups!.length === 1 ? "grid grid-cols-3 gap-x-8" : ""}>
                      {g.links.map((x) => (
                        <li key={x.href}>
                          <Link href={x.href} onClick={() => setOpen(null)} className="group block py-2">
                            <span className="font-medium underline-offset-4 group-hover:text-green group-hover:underline">{x.label}</span>
                            {x.note && <span className="block text-[.95rem] leading-snug text-soft">{x.note}</span>}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
              <Link href={active.href} onClick={() => setOpen(null)} className="link mt-8 inline-block">{t("nav.all", { x: active.label })}</Link>
            </div>
            {active.photo && (
              <Link href={active.photo.href} onClick={() => setOpen(null)} className="zoom block">
                <div className="shot aspect-[4/3]"><Image src={active.photo.src} alt={active.photo.alt} fill sizes="24rem" quality={60} /></div>
                <p className="mt-3 font-medium">{active.photo.caption}</p>
              </Link>
            )}
          </div>
        )}
      </div>

      <dialog ref={sheet} aria-label={t("nav.main")} className="sheet m-0 h-dvh max-h-none w-screen max-w-none bg-white text-ink xl:hidden" onClick={(e) => (e.target as HTMLElement).closest("a") && sheet.current?.close()}>
        <div className="wrap flex h-20 items-center justify-between">
          <Logo className="h-8 w-auto text-green" />
          <button type="button" className="icon-btn" aria-label={t("close")} onClick={() => sheet.current?.close()}><X className="size-6" aria-hidden /></button>
        </div>
        <nav aria-label={t("nav.main")} className="wrap pb-16">
          {items.map((i) =>
            i.groups ? (
              <details key={i.key} name="menu" className="group border-b border-line">
                <summary className="d3 flex min-h-16 list-none items-center justify-between [&::-webkit-details-marker]:hidden">{i.label}<ChevronDown className="size-5 transition-transform group-open:rotate-180" aria-hidden /></summary>
                <div className="pb-5">
                  {i.groups.map((g, k) => (
                    <div key={k} className="mb-3">
                      {g.title && <p className="font-semibold text-green">{g.title}</p>}
                      <ul className="grid grid-cols-2 gap-x-4">{g.links.map((x) => <li key={x.href}><Link href={x.href} className="flex min-h-11 items-center">{x.label}</Link></li>)}</ul>
                    </div>
                  ))}
                  <Link href={i.href} className="link inline-flex min-h-11 items-center">{t("nav.all", { x: i.label })}</Link>
                </div>
              </details>
            ) : (
              <Link key={i.key} href={i.href} className="d3 flex min-h-16 items-center border-b border-line">{i.label}</Link>
            ),
          )}
          <Link href={href("/account")} className="mt-6 flex min-h-11 items-center gap-3 font-medium"><UserRound className="size-5" aria-hidden />{t("nav.account")}</Link>
          <Link href={href("/contact")} className="btn btn-line mt-4 w-full">{t("nav.contact")}</Link>
          <Link href={href("/plan")} className="btn btn-primary mt-3 w-full">{t("cta.plan")}</Link>
        </nav>
      </dialog>
    </header>
  );
}
