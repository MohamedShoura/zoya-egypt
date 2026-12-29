"use client";
import { createContext, useContext, type ReactNode } from "react";
import type { Key } from "@/dict/ui";
import type { Locale } from "@/lib/locales";

type Ctx = { locale: Locale; dict: Record<Key, string>; whatsapp: string; tracking: boolean };
const C = createContext<Ctx | null>(null);
export const I18n = ({ value, children }: { value: Ctx; children: ReactNode }) => <C.Provider value={value}>{children}</C.Provider>;
export function useI18n() {
  const c = useContext(C);
  if (!c) throw new Error("I18n provider missing");
  return { ...c, t: (k: Key, v?: Record<string, string | number>) => (v ? c.dict[k].replace(/\{(\w+)\}/g, (_, x) => String(v[x] ?? "")) : c.dict[k]), href: (p: string) => `/${c.locale}${p}` };
}
