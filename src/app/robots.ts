import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
// Private summary and quotation links are not listed here: naming them would advertise them. They answer with a noindex header instead.
export const dynamic = "force-dynamic"; // the public address comes from the server, not from the build
export default function robots(): MetadataRoute.Robots { return { rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/"] }, sitemap: `${SITE_URL}/sitemap.xml` }; }
