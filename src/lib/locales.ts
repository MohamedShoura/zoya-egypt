/** Languages. Add translations in `dict/` and content, then set `live: true` to open a language. */
export const LANGUAGES = {
  en: { name: "English", dir: "ltr", intl: "en-GB", live: true },
  ar: { name: "العربية", dir: "rtl", intl: "ar-EG-u-nu-latn", live: true },
  de: { name: "Deutsch", dir: "ltr", intl: "de-DE", live: false },
  fr: { name: "Français", dir: "ltr", intl: "fr-FR", live: false },
  it: { name: "Italiano", dir: "ltr", intl: "it-IT", live: false },
  es: { name: "Español", dir: "ltr", intl: "es-ES", live: false },
} as const;
export type Locale = "en" | "ar";
export const LOCALES: Locale[] = ["en", "ar"];
export const DEFAULT_LOCALE: Locale = "en";
export const isLocale = (v: string): v is Locale => (LOCALES as string[]).includes(v);
export const dirOf = (l: Locale) => LANGUAGES[l].dir;

export type L = { en: string; ar: string };
/** Read a bilingual value; falls back to English so nothing renders empty while a translation is pending. */
export const pick = (v: L | undefined | null, l: Locale) => (v ? v[l] || v.en : "");

export const fmtDate = (d: string | Date, l: Locale, o: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" }) =>
  new Intl.DateTimeFormat(LANGUAGES[l].intl, { timeZone: "UTC", ...o }).format(typeof d === "string" ? new Date(d) : d);
export const fmtNumber = (n: number, l: Locale) => new Intl.NumberFormat(LANGUAGES[l].intl).format(n);
export const fmtMoney = (n: number, currency: string, l: Locale) =>
  new Intl.NumberFormat(LANGUAGES[l].intl, { style: "currency", currency, maximumFractionDigits: 0 }).format(n);
