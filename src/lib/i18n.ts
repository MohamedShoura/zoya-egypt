import "server-only";
import { cache } from "react";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { getDb } from "@/db";
import { settings } from "@/db/schema";
import { UI, type Key } from "@/dict/ui";
import { isLocale, type Locale } from "./locales";

/** UI text with the edits made under Translations in the control center on top. */
export const getDict = cache(async (l: Locale) => {
  const [r] = await (await getDb()).select().from(settings).where(eq(settings.key, "translations"));
  const over = (r?.value ?? {}) as Record<string, Partial<Record<Locale, string>>>;
  return Object.fromEntries((Object.keys(UI) as Key[]).map((k) => [k, over[k]?.[l] || UI[k][l]])) as Record<Key, string>;
});
export type T = (k: Key, vars?: Record<string, string | number>) => string;
export const getT = async (l: Locale): Promise<T> => {
  const d = await getDict(l);
  return (k, v) => fill(d[k], v);
};
const fill = (s: string, v?: Record<string, string | number>) => (v ? s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? "")) : s);

export async function localeOf(params: Promise<{ locale: string }>): Promise<Locale> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return locale;
}
