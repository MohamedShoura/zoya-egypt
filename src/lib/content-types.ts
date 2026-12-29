import { z } from "zod";
import { TAG_KEYS } from "./tags";

const L = z.object({ en: z.string().trim(), ar: z.string().trim() });
const LReq = z.object({ en: z.string().trim().min(1, "English text is required"), ar: z.string().trim() });
const tags = z.array(z.enum(TAG_KEYS as [string, ...string[]])).default([]);
const slugs = z.array(z.string()).default([]);

export const SCHEMAS = {
  destination: z.object({
    name: LReq, region: z.enum(["egypt", "world"]), tagline: LReq, intro: LReq, image: z.string().min(1), gallery: slugs,
    bestTime: L, idealStay: L, highlights: z.array(L).default([]), tags, seoTitle: L.optional(), seoDescription: L.optional(),
  }),
  journey: z.object({
    title: LReq, summary: LReq, destinations: slugs, days: z.number().int().min(1), nights: z.number().int().min(0), image: z.string().min(1), gallery: slugs, tags,
    featured: z.boolean().default(false),
    itinerary: z.array(z.object({ title: L, text: L })).default([]),
    included: z.array(L).default([]), excluded: z.array(L).default([]), priceFactors: z.array(L).default([]), options: z.array(L).default([]),
    hotels: L, rooms: L, meals: L, flights: L, transfers: L, tours: L, cancellation: L,
    video: z.string().default(""),
    priceFrom: z.number().nullable().default(null), currency: z.string().default("EGP"), priceVerified: z.boolean().default(false),
    dates: z.array(z.string()).default([]), seoTitle: L.optional(), seoDescription: L.optional(),
  }),
  experience: z.object({ name: LReq, summary: LReq, body: LReq, image: z.string().min(1), tags, points: z.array(L).default([]), seoTitle: L.optional(), seoDescription: L.optional() }),
  service: z.object({ name: LReq, summary: LReq, body: LReq, image: z.string().min(1), group: z.enum(["travel", "business", "faith"]), flag: z.string(), points: z.array(L).default([]), seoTitle: L.optional(), seoDescription: L.optional() }),
  story: z.object({ title: LReq, excerpt: LReq, image: z.string().min(1), date: z.string(), body: z.array(L).default([]), related: slugs, seoTitle: L.optional(), seoDescription: L.optional() }),
  faq: z.object({ q: LReq, a: LReq, topic: z.enum(["planning", "price", "business", "faith", "account"]) }),
  testimonial: z.object({ name: z.string().min(1), context: L, text: LReq, permission: z.boolean().default(false) }),
  offer: z.object({ title: LReq, text: LReq, image: z.string().min(1), journey: z.string().default(""), price: z.number().nullable().default(null), currency: z.string().default("EGP"), validUntil: z.string().min(1), conditions: L }),
} as const;

export type ContentType = keyof typeof SCHEMAS;
export type Data<T extends ContentType> = z.infer<(typeof SCHEMAS)[T]>;
export type Item<T extends ContentType> = { id: string; slug: string; status: string; verification: string; sort: number; updatedAt: Date } & Data<T>;

export type FieldKind = "l" | "ltext" | "llist" | "days" | "text" | "number" | "bool" | "image" | "images" | "tags" | "slugs" | "select" | "date" | "dates";
export type Field = { key: string; label: string; kind: FieldKind; hint?: string; options?: string[]; of?: ContentType };
const seo: Field[] = [
  { key: "seoTitle", label: "Search title", kind: "l", hint: "Optional. Falls back to the main title." },
  { key: "seoDescription", label: "Search description", kind: "ltext", hint: "Optional. Falls back to the summary." },
];

/** Drives the generic editor in the control center: add a field here and it appears in the form. */
export const EDITOR: Record<ContentType, { label: string; plural: string; title: string; path?: string; fields: Field[] }> = {
  destination: { label: "Destination", plural: "Destinations", title: "name", path: "destinations", fields: [
    { key: "name", label: "Name", kind: "l" }, { key: "region", label: "Region", kind: "select", options: ["egypt", "world"] }, { key: "tagline", label: "One line", kind: "l" }, { key: "intro", label: "Introduction", kind: "ltext" },
    { key: "image", label: "Main photo", kind: "image" }, { key: "gallery", label: "Gallery", kind: "images" }, { key: "bestTime", label: "Best time", kind: "l" }, { key: "idealStay", label: "Ideal stay", kind: "l" }, { key: "highlights", label: "Highlights", kind: "llist" }, { key: "tags", label: "Tags", kind: "tags" }, ...seo ] },
  journey: { label: "Journey", plural: "Packages & journeys", title: "title", path: "journeys", fields: [
    { key: "title", label: "Title", kind: "l" }, { key: "summary", label: "Summary", kind: "ltext" }, { key: "featured", label: "Feature on the homepage", kind: "bool" }, { key: "destinations", label: "Destinations", kind: "slugs", of: "destination" },
    { key: "days", label: "Days", kind: "number" }, { key: "nights", label: "Nights", kind: "number" }, { key: "image", label: "Main photo", kind: "image" }, { key: "gallery", label: "Gallery", kind: "images" }, { key: "video", label: "Video file URL", kind: "text", hint: "Optional MP4/WebM you own. The video block appears only when set." }, { key: "tags", label: "Tags", kind: "tags" },
    { key: "itinerary", label: "Day by day", kind: "days" }, { key: "included", label: "Included", kind: "llist" }, { key: "excluded", label: "Not included", kind: "llist" }, { key: "priceFactors", label: "What changes the price", kind: "llist" }, { key: "options", label: "Optional activities", kind: "llist" },
    { key: "hotels", label: "Hotels", kind: "l" }, { key: "rooms", label: "Rooms", kind: "l" }, { key: "meals", label: "Meals", kind: "l" }, { key: "flights", label: "Flights", kind: "l" }, { key: "transfers", label: "Transfers", kind: "l" }, { key: "tours", label: "Tours", kind: "l" }, { key: "cancellation", label: "Cancellation", kind: "l" },
    { key: "priceFrom", label: "Starting price per person", kind: "number", hint: "Shown publicly only when “Price verified” is on." }, { key: "currency", label: "Currency", kind: "select", options: ["EGP", "USD", "EUR", "SAR", "AED"] }, { key: "priceVerified", label: "Price verified", kind: "bool" }, { key: "dates", label: "Departure dates", kind: "dates", hint: "Only dates you can really operate." }, ...seo ] },
  experience: { label: "Experience", plural: "Experiences", title: "name", path: "experiences", fields: [
    { key: "name", label: "Name", kind: "l" }, { key: "summary", label: "Summary", kind: "ltext" }, { key: "body", label: "Text", kind: "ltext" }, { key: "image", label: "Photo", kind: "image" }, { key: "tags", label: "Tags", kind: "tags" }, { key: "points", label: "Ideas", kind: "llist" }, ...seo ] },
  service: { label: "Service", plural: "Services", title: "name", path: "services", fields: [
    { key: "name", label: "Name", kind: "l" }, { key: "summary", label: "Summary", kind: "ltext" }, { key: "body", label: "Text", kind: "ltext" }, { key: "image", label: "Photo", kind: "image" }, { key: "group", label: "Group", kind: "select", options: ["travel", "business", "faith"] }, { key: "flag", label: "Service switch", kind: "text", hint: "The page is public only while this switch is on in Service activation." }, { key: "points", label: "What it covers", kind: "llist" }, ...seo ] },
  story: { label: "Story", plural: "Stories", title: "title", path: "stories", fields: [
    { key: "title", label: "Title", kind: "l" }, { key: "excerpt", label: "Excerpt", kind: "ltext" }, { key: "image", label: "Photo", kind: "image" }, { key: "date", label: "Date", kind: "date" }, { key: "body", label: "Paragraphs", kind: "llist", hint: "Start a paragraph with ## to make it a heading." }, { key: "related", label: "Related journeys", kind: "slugs", of: "journey" }, ...seo ] },
  offer: { label: "Offer", plural: "Special offers", title: "title", fields: [
    { key: "title", label: "Title", kind: "l" }, { key: "text", label: "Text", kind: "ltext" }, { key: "image", label: "Photo", kind: "image" }, { key: "journey", label: "Journey slug", kind: "text" }, { key: "price", label: "Price per person", kind: "number" }, { key: "currency", label: "Currency", kind: "select", options: ["EGP", "USD", "EUR", "SAR", "AED"] }, { key: "validUntil", label: "Valid until", kind: "date", hint: "The offer disappears from the site after this day." }, { key: "conditions", label: "Conditions", kind: "ltext" } ] },
  testimonial: { label: "Testimonial", plural: "Testimonials", title: "name", fields: [
    { key: "name", label: "Customer name", kind: "text" }, { key: "context", label: "Trip or company", kind: "l" }, { key: "text", label: "Their words", kind: "ltext" }, { key: "permission", label: "Written permission on file", kind: "bool", hint: "Required before it can be shown." } ] },
  faq: { label: "Question", plural: "FAQs", title: "q", fields: [
    { key: "q", label: "Question", kind: "l" }, { key: "a", label: "Answer", kind: "ltext", hint: "The concierge answers from these texts." }, { key: "topic", label: "Topic", kind: "select", options: ["planning", "price", "business", "faith", "account"] } ] },
};
export const CONTENT_TYPES = Object.keys(EDITOR) as ContentType[];
