"use client";
import { Menu } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
export function SideNav({ head, groups, children }: { head: ReactNode; groups: { g: string; links: { href: string; label: string }[] }[]; children: ReactNode }) {
  const path = usePathname(), [open, setOpen] = useState(false);
  return (<><div className="flex items-center justify-between px-5 py-4">{head}<button type="button" aria-expanded={open} aria-controls="side" className="icon-btn lg:hidden" aria-label="Menu" onClick={() => setOpen(!open)}><Menu className="size-6" aria-hidden /></button></div>
    <div id="side" className={open ? "" : "hidden lg:block"}><nav aria-label="Control center" className="pb-4">{groups.map(({ g, links }) => <div key={g} className="mt-3"><h2 className="px-5 py-1.5 text-[.9rem] text-[#a9bfc8]">{g}</h2><ul>{links.map((l) => { const on = l.href === "/admin" ? path === l.href : path.startsWith(l.href); return <li key={l.href}><Link href={l.href} onClick={() => setOpen(false)} aria-current={on ? "page" : undefined} className={`flex min-h-10 items-center border-s-[3px] px-[1.1rem] text-[.95rem] ${on ? "border-[#4fc79b] bg-white/10 font-semibold" : "border-transparent hover:bg-white/5"}`}>{l.label}</Link></li>; })}</ul></div>)}</nav>{children}</div></>);
}
