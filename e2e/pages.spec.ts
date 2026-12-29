import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { signIn, visitor } from "./helpers";
const PAGES = ["", "/journeys", "/journeys/cairo-and-the-nile", "/destinations", "/destinations/luxor", "/egypt", "/world", "/experiences", "/experiences/honeymoon", "/services", "/services/umrah-hajj", "/business", "/business/request", "/plan", "/compare", "/favorites", "/mood", "/concierge", "/stories", "/offers", "/about", "/contact", "/account", "/privacy", "/terms", "/photo-credits"];
async function audit(p: Page, u: string) { const r = await new AxeBuilder({ page: p }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze(); expect(r.violations.map((v) => `${u}: ${v.id} ${v.nodes.slice(0, 2).map((n) => n.target.join(" ")).join(" | ")}`)).toEqual([]); }

for (const l of ["en", "ar"]) test(`${l}: every link in the site answers, every page has one h1, metadata and working images`, async ({ browser }) => {
  test.setTimeout(150_000);
  const p = await visitor(browser), sm = await (await p.request.get("/sitemap.xml")).text(), queue = [...new Set([`/${l}`, ...PAGES.map((x) => `/${l}${x}`), ...[...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname).filter((x) => x.startsWith(`/${l}`))])], seen = new Set(queue), bad: string[] = [], imgs = new Set<string>(), titles = new Map<string, string>();
  const one = async (u: string) => {
    const r = await p.request.get(u), html = r.ok() ? await r.text() : ""; if (!r.ok()) return void bad.push(`${r.status()} ${u}`); if (!/html/.test(r.headers()["content-type"])) return;
    const h1 = (html.match(/<h1[\s>]/g) ?? []).length; if (h1 !== 1) bad.push(`${h1} h1 ${u}`); if (!/<link rel="canonical"/.test(html) || !/hrefLang="ar"/i.test(html)) if (!/plan\/|quote\//.test(u)) bad.push(`no canonical or hreflang ${u}`);
    const t = /<title>([^<]*)/.exec(html)?.[1] ?? ""; if (!t) bad.push(`no title ${u}`); else if (!u.includes("?") && titles.has(t)) bad.push(`same title ${u} = ${titles.get(t)}`); else if (!u.includes("?")) titles.set(t, u);
    for (const m of html.matchAll(/<a[^>]+href="(\/[^"#]*)/g)) { const h = m[1].replace(/&amp;/g, "&"); if (h.startsWith(`/${l}`) && !seen.has(h)) { seen.add(h); queue.push(h); } } for (const m of html.matchAll(/(?:src|srcSet)="(\/[^" ]+)/g)) imgs.add(m[1].replace(/&amp;/g, "&"));
  };
  while (queue.length) await Promise.all(queue.splice(0, 8).map(one));
  const files = [...new Set([...imgs].map((i) => (i.startsWith("/_next/image") ? decodeURIComponent(/url=([^&]+)/.exec(i)![1]) : i)))]; for (const f of files) { const r = await p.request.get(f); if (!r.ok()) bad.push(`${r.status()} ${f}`); }
  expect(bad).toEqual([]); expect(seen.size).toBeGreaterThan(60);
});
for (const w of [375, 390, 430, 768, 1024, 1440, 1920]) test(`no sideways scroll or script errors at ${w}px`, async ({ browser }) => {
  test.setTimeout(120_000);
  const p = await visitor(browser, "no", { viewport: { width: w, height: 900 }, isMobile: w < 768, hasTouch: w < 768 }), bad: string[] = []; p.on("pageerror", (e) => bad.push(e.message)); p.on("console", (m) => m.type() === "error" && bad.push(`${p.url()} ${m.text()}`));
  for (const l of ["en", "ar"]) for (const x of ["", "/journeys", "/journeys/cairo-and-the-nile", "/destinations/luxor", "/plan", "/business/request", "/contact", "/mood", "/compare"]) { await p.goto(`/${l}${x}`); const over = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); if (over > 0) bad.push(`${l}${x} +${over}px`); }
  expect(bad).toEqual([]);
});
for (const l of ["en", "ar"]) for (const half of [0, 1]) test(`${l}: accessibility rules, part ${half + 1}`, async ({ browser }) => { test.setTimeout(150_000); const p = await visitor(browser, "no", { reducedMotion: "reduce" }); for (const x of PAGES.filter((_, i) => i % 2 === half)) { await p.goto(`/${l}${x}`); await audit(p, `${l}${x}`); } });
test("accessibility rules in the control center", async ({ browser }) => { test.setTimeout(120_000); const p = await visitor(browser); await signIn(p); for (const u of ["", "/leads", "/leads?view=board", "/content/journey", "/content/faq/new", "/users", "/settings", "/services", "/media", "/audit", "/integrations"]) { await p.goto(`/admin${u}`); await audit(p, u); } });
test("menus work by keyboard and on a phone", async ({ browser }) => {
  const d = await visitor(browser, "no", { viewport: { width: 1440, height: 900 } }); await d.goto("/en"); const b = d.locator("header").getByRole("button", { name: "Egypt", exact: true }); await b.focus(); await d.keyboard.press("Enter"); await expect(b).toHaveAttribute("aria-expanded", "true"); await expect(d.locator("header a[href='/en/destinations/luxor']").first()).toBeVisible(); await d.keyboard.press("Escape"); await expect(b).toHaveAttribute("aria-expanded", "false");
  const m = await visitor(browser, "no", { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); await m.goto("/en"); await m.getByRole("button", { name: "Open menu" }).click(); await m.locator("dialog[open] summary").filter({ hasText: "Journeys" }).click(); await m.locator("dialog[open] a[href='/en/journeys']").first().click(); await expect(m).toHaveURL(/journeys/); await m.getByRole("navigation", { name: "Quick links" }).getByRole("link", { name: "Plan", exact: true }).click(); await expect(m).toHaveURL(/plan/);
});
