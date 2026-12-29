import type { L } from "./locales";
/** One vocabulary shared by destinations, journeys, experiences, the traveller selector, the mood finder and the concierge. */
export const TAGS = {
  culture: { en: "Culture & history", ar: "ثقافة وتاريخ" },
  beach: { en: "Beach & sea", ar: "بحر وشواطئ" },
  adventure: { en: "Adventure", ar: "مغامرة" },
  desert: { en: "Desert", ar: "صحراء" },
  river: { en: "Nile & cruises", ar: "النيل والرحلات البحرية" },
  romance: { en: "Honeymoon", ar: "شهر العسل" },
  family: { en: "Family", ar: "عائلات" },
  luxury: { en: "Luxury", ar: "فخامة" },
  wellness: { en: "Wellness & rest", ar: "استجمام وراحة" },
  city: { en: "City breaks", ar: "مدن" },
  nature: { en: "Nature & wildlife", ar: "طبيعة وحياة برية" },
  faith: { en: "Faith journeys", ar: "رحلات دينية" },
  study: { en: "School & university", ar: "مدارس وجامعات" },
  business: { en: "Business & groups", ar: "أعمال ومجموعات" },
} satisfies Record<string, L>;
export type Tag = keyof typeof TAGS;
export const TAG_KEYS = Object.keys(TAGS) as Tag[];
