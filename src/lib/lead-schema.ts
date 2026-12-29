import { z } from "zod";
const opt = (n: number) => z.string().trim().max(n).optional().default("");
const date = z.union([z.literal(""), z.iso.date()]).optional().default("");
export const KINDS = ["trip", "quote", "consultation", "corporate", "contact", "concierge"] as const;

export const leadSchema = z
  .object({
    kind: z.enum(KINDS),
    locale: z.enum(["en", "ar"]),
    contact: z.object({ name: z.string().trim().min(2, "name").max(120), email: z.union([z.literal(""), z.email("email")]).optional().default(""), phone: z.string().trim().max(30).regex(/^[\d\s()+-]*$/, "phone").optional().default(""), company: opt(160), prefers: z.enum(["whatsapp", "phone", "email"]).default("whatsapp") }),
    destinations: z.array(z.string().max(60)).max(12).default([]),
    journey: opt(80),
    startDate: date,
    endDate: date,
    travellers: z.number().int().min(1).max(5000).optional(),
    budget: opt(80),
    /** Flat, bounded extras. Nested objects are refused so nothing unexpected is stored. */
    details: z.record(z.string().max(40), z.union([z.string().max(2000), z.number(), z.boolean(), z.array(z.string().max(120)).max(30)])).default({}),
    consent: z.literal(true, "consent"),
    /** Honeypot: people never see it, bots fill it. */
    website: z.string().max(200).optional().default(""),
  })
  // `when` runs this even if other fields failed, so people see every problem at once.
  .refine((v) => !!v.contact?.email || String(v.contact?.phone ?? "").replace(/\D/g, "").length >= 7, { message: "reach", path: ["contact", "phone"], when: () => true })
  .refine((v) => !v.startDate || !v.endDate || v.endDate >= v.startDate, { message: "dates", path: ["endDate"] });
export type LeadInput = z.infer<typeof leadSchema>;
export type LeadDraft = z.input<typeof leadSchema>;
