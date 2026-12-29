import type { L } from "./locales";
/** How abroad is grouped in the menu and filters. A destination missing here is listed under "More". */
export const REGIONS: { key: string; name: L; slugs: string[] }[] = [
  { key: "europe", name: { en: "Europe", ar: "أوروبا" }, slugs: ["istanbul", "paris", "rome", "santorini"] },
  { key: "asia", name: { en: "Asia and islands", ar: "آسيا والجزر" }, slugs: ["maldives", "bali", "phuket"] },
  { key: "gulf", name: { en: "Middle East", ar: "الشرق الأوسط" }, slugs: ["dubai"] },
  { key: "africa", name: { en: "Africa", ar: "أفريقيا" }, slugs: ["kenya", "cape-town"] },
];
