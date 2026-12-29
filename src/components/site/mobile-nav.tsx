"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, Heart, House, MessageCircle, Route } from "lucide-react";
import { useI18n } from "./i18n";
import { useShelf } from "./shelf";
import { WhatsApp } from "./whatsapp";

export function MobileNav() {
  const { t, href } = useI18n();
  const { saved, ready } = useShelf();
  const path = usePathname();
  const cls = "relative flex min-h-[4.25rem] flex-1 flex-col items-center justify-center gap-1 text-[.8rem] font-medium aria-[current=page]:text-green";
  const items = [
    { h: href(""), i: House, l: t("tab.home") },
    { h: href("/destinations"), i: Compass, l: t("tab.explore") },
    { h: href("/plan"), i: Route, l: t("tab.plan") },
    { h: href("/favorites"), i: Heart, l: t("tab.saved") },
  ];
  return (
    <nav aria-label={t("nav.quick")} className="no-print fixed inset-x-0 bottom-0 z-40 flex border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
      {items.map(({ h, i: Icon, l }) => (
        <Link key={h} href={h} className={cls} aria-current={path === h ? "page" : undefined}>
          <Icon className="size-[1.35rem]" aria-hidden />{l}
          {Icon === Heart && ready && saved.length > 0 && <span className="absolute start-1/2 top-2 ms-2 grid size-4.5 place-items-center rounded-full bg-green text-[.7rem] text-white">{saved.length}</span>}
        </Link>
      ))}
      <WhatsApp className={cls}><MessageCircle className="size-[1.35rem]" aria-hidden />{t("tab.chat")}</WhatsApp>
    </nav>
  );
}
