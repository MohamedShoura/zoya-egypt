import "server-only";
import { usingEmbedded } from "@/db";

export type Status = "Connected" | "Configured" | "Pending Credentials" | "Pending Supplier Approval" | "Unavailable";
export type Integration = { key: string; name: string; group: "Core" | "Messaging" | "Marketing" | "AI & automation" | "Suppliers" | "Payments"; status: Status; does: string; needs: string };
const has = (...k: string[]) => k.every((x) => !!process.env[x]);
const cred = (...k: string[]): Status => (has(...k) ? "Configured" : "Pending Credentials");

/** "Connected" is used only for something this process has really reached. Everything else says what is missing. */
export const listIntegrations = (): Integration[] => [
  { key: "db", name: usingEmbedded() ? "PostgreSQL (embedded, local)" : "PostgreSQL", group: "Core", status: "Connected", does: "Stores content, requests, quotations and bookings.", needs: usingEmbedded() ? "Set DATABASE_URL to a hosted PostgreSQL before launch." : "Nothing." },
  { key: "wa-link", name: "WhatsApp hand-off links", group: "Messaging", status: "Configured", does: "Opens WhatsApp with a message the visitor can edit. No API.", needs: "Confirm the WhatsApp number in Settings." },
  { key: "wa-api", name: "WhatsApp Business Platform", group: "Messaging", status: "Pending Credentials", does: "Not built: automated templates and inbox.", needs: "Meta business verification, a dedicated number and approved templates." },
  { key: "smtp", name: "E-mail notifications (SMTP, incl. Gmail)", group: "Messaging", status: cred("SMTP_URL", "MAIL_FROM", "MAIL_TO_SALES"), does: "Tells the sales team about every new request.", needs: "SMTP_URL, MAIL_FROM, MAIL_TO_SALES." },
  { key: "gcal", name: "Google Calendar", group: "Messaging", status: "Pending Credentials", does: "Follow-ups export as calendar files today; live sync is not built.", needs: "Google Cloud OAuth client." },
  { key: "webhook", name: "n8n / CRM webhook", group: "AI & automation", status: cred("LEAD_WEBHOOK_URL", "LEAD_WEBHOOK_SECRET"), does: "Posts every new request, signed with HMAC-SHA256.", needs: "LEAD_WEBHOOK_URL, LEAD_WEBHOOK_SECRET." },
  { key: "ai", name: "Claude (AI concierge)", group: "AI & automation", status: cred("ANTHROPIC_API_KEY"), does: "Free conversation grounded in published content. The guided concierge runs without it.", needs: "ANTHROPIC_API_KEY." },
  { key: "ga4", name: "Google Analytics 4", group: "Marketing", status: cred("NEXT_PUBLIC_GA4_ID"), does: "Loads after consent. Receives event names and slugs only.", needs: "NEXT_PUBLIC_GA4_ID." },
  { key: "gtm", name: "Google Tag Manager", group: "Marketing", status: cred("NEXT_PUBLIC_GTM_ID"), does: "Loads after consent.", needs: "NEXT_PUBLIC_GTM_ID. Review tags for personal data." },
  { key: "pixel", name: "Meta Pixel", group: "Marketing", status: cred("NEXT_PUBLIC_META_PIXEL_ID"), does: "Loads after consent.", needs: "NEXT_PUBLIC_META_PIXEL_ID." },
  { key: "capi", name: "Meta Conversions API", group: "Marketing", status: "Pending Credentials", does: "Not built.", needs: "Pixel access token and a decision on what may be shared." },
  { key: "maps", name: "Google Maps", group: "Marketing", status: "Unavailable", does: "Not needed: the site draws its own maps. Contact links open Google Maps.", needs: "Nothing." },
  { key: "pay", name: "Payment gateway", group: "Payments", status: "Pending Supplier Approval", does: "Not built. No page takes payment.", needs: "Merchant contract, then a tested checkout." },
  ...(["RateHawk", "TBO", "WebBeds", "GTBeds", "Infinity Bookings", "Amadeus"] as const).map((name) => ({ key: name.toLowerCase().replace(/\s/g, "-"), name, group: "Suppliers" as const, status: "Pending Supplier Approval" as const, does: "Adapter interface only. No availability or price is requested or shown.", needs: "A signed agreement and the provider's own API documentation." })),
];
