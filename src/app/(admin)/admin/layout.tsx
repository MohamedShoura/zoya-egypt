import type { Metadata } from "next";
import { Figtree } from "next/font/google";
import type { ReactNode } from "react";
import { LogoDefs } from "@/components/site/marks";
import "../../globals.css";
const body = Figtree({ subsets: ["latin"], variable: "--f-body", display: "swap" });
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: { default: "Control center", template: "%s | ZOYA control center" }, robots: { index: false, follow: false } };
export default function Layout({ children }: { children: ReactNode }) { return <html data-scroll-behavior="smooth" lang="en" dir="ltr" className={`${body.variable}`}><body className="bg-mist"><LogoDefs />{children}</body></html>; }
