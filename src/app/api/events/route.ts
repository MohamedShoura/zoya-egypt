import { z } from "zod";
import { getDb } from "@/db";
import { events } from "@/db/schema";
import { allow } from "@/lib/rate-limit";

const Body = z.object({
  name: z.enum(["page_view", "whatsapp_click", "phone_click", "package_view", "package_compare", "quote_request", "form_submit", "builder_start", "builder_complete", "corporate_inquiry", "pdf_download", "mood_complete", "concierge_open", "favorite_add"]),
  path: z.string().max(200).regex(/^\/[\w/.-]*$/),
  slug: z.string().max(200).regex(/^[\w:,-]*$/).optional(),
  locale: z.enum(["en", "ar"]),
  source: z.string().max(30).regex(/^[\w-]+$/),
  visit: z.union([z.literal(""), z.uuid()]),
});
export async function POST(req: Request) {
  // Consent is checked here too, so a stray script cannot record without it.
  if (!/zoya_consent=yes/.test(req.headers.get("cookie") ?? "")) return new Response(null, { status: 204 });
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return Response.json({ error: "invalid event" }, { status: 400 });
  if (!(await allow("event", 300, 600))) return Response.json({ error: "too many" }, { status: 429 });
  await (await getDb()).insert(events).values(p.data);
  return new Response(null, { status: 204 });
}
