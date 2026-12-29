/** Rebuilds docs/sitemap.md from the starting content: npx tsx scripts/sitemap-doc.ts */
import { writeFileSync } from "node:fs";
import { destinations } from "../src/content/seed/destinations";
import { journeys } from "../src/content/seed/journeys";
import { experiences, flagSeed, services, stories } from "../src/content/seed/rest";

type Any = { slug: string; data: { name?: { en: string }; title?: { en: string }; flag?: string } };
const list = (path: string, items: readonly unknown[]) => (items as Any[]).map((i) => `- \`${path}/${i.slug}\` ${(i.data.name ?? i.data.title)!.en}`).join("\n");
const off = new Set(flagSeed.filter((f) => !f[2]).map((f) => f[0] as string));
const isOff = (s: unknown) => off.has((s as Any).data.flag ?? "");

writeFileSync("docs/sitemap.md", `# Sitemap

Every public address exists in English (\`/en\`) and Arabic (\`/ar\`). \`/\` sends the visitor to the right language. The live list for search engines is \`/sitemap.xml\`.

## Main pages

- \`/\` Home, 13 sections
- \`/egypt\` Discover Egypt, with map
- \`/world\` Explore the world, with map
- \`/destinations\` All destinations
- \`/journeys\` Search, filters, compare
- \`/experiences\` Travel styles
- \`/services\` Services
- \`/business\` ZOYA for business
- \`/business/request\` Corporate and event brief
- \`/plan\` Trip builder
- \`/mood\` Travel mood questions
- \`/compare\` Comparison
- \`/favorites\` Saved items
- \`/offers\` Special offers
- \`/stories\` Travel notes
- \`/about\` About ZOYA
- \`/contact\` Contact and call request
- \`/concierge\` Concierge
- \`/account\` Customer account
- \`/privacy\`, \`/terms\`, \`/photo-credits\`

Private links, never indexed: \`/plan/{token}\`, \`/quote/{token}\`.

## Destinations

${list("/destinations", destinations)}

## Journeys (each with a PDF)

${list("/journeys", journeys)}

## Experiences

${list("/experiences", experiences)}

## Services, public

${list("/services", services.filter((s) => !isOff(s)))}

## Services, switched off until confirmed

${list("/services", services.filter(isOff))}

## Travel notes

${list("/stories", stories)}

## Control center

\`/admin\`: dashboard, leads, customers, corporate, quotations, bookings, content (destinations, journeys, experiences, services, offers, notes, testimonials, questions), media, translations, services, settings, analytics, users, integrations, audit log, profile.
`);
