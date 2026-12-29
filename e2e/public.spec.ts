import { expect, test } from "@playwright/test";
import { signIn, tag, visitor } from "./helpers";

test("trip builder: ten steps, saved request, PDF, and the lead reaches the CRM", async ({ browser }) => {
  const p = await visitor(browser), name = `Trip ${tag()}`, next = () => p.getByRole("button", { name: "Next" }).click(), h = (t: string) => expect(p.getByRole("heading", { name: t })).toBeVisible();
  await p.goto("/en/plan");
  await p.getByRole("button", { name: "Riyadh" }).click(); await next();
  await h("Where would you like to go?"); await next();
  await expect(p.getByRole("alert").filter({ hasText: /\w/ })).toBeVisible(); // a place is needed
  for (const x of ["Cairo", "Luxor"]) await p.getByRole("button", { name: x, exact: false }).first().click();
  await next(); await h("When are you travelling?"); await p.getByLabel("Number of nights").fill("6");
  await next(); await h("Who is travelling?"); await p.getByRole("button", { name: /More: .*hild/ }).click(); await p.getByLabel(/child 1|age/i).first().selectOption({ index: 5 }).catch(() => p.getByLabel(/child 1|age/i).first().fill("6"));
  await next(); await h("What budget suits you?"); await p.getByRole("radio").first().check();
  await next(); await h("How do you like to stay?"); await p.getByRole("radio").first().check();
  await next(); await h("What should the days be about?");
  await p.reload(); await h("What should the days be about?"); // the draft survives a reload
  await next(); await p.getByRole("button", { name: "See my route" }).click(); await h("Your suggested route"); await p.locator("main .btn-primary").last().click(); await h("Where should we send it?");
  await p.getByLabel("Your name").fill(name); await p.getByLabel("Email", { exact: true }).first().fill("trip@example.com"); await p.locator("[name=consent]").check();
  await p.getByRole("button", { name: "Send my trip" }).click();
  await expect(p).toHaveURL(/\/en\/plan\/.{20,}/); await expect(p.locator("main")).toContainText("ZE-");
  const pdf = await p.request.get(`${p.url()}/pdf`); expect(pdf.headers()["content-type"]).toContain("pdf"); expect((await pdf.body()).subarray(0, 4).toString()).toBe("%PDF");
  const a = await visitor(browser); await signIn(a); await a.goto(`/admin/leads?q=${encodeURIComponent(name)}`); await a.getByRole("link", { name }).click(); await expect(a.locator("main")).toContainText("Riyadh");
});
test("forms explain what is missing and keep what was typed", async ({ browser }) => {
  const p = await visitor(browser); await p.goto("/en/contact");
  const f = p.locator("main form").first(); await f.getByLabel("Your name").fill("Nadia"); await f.getByRole("button", { name: "Send request" }).click();
  await expect(f.getByText("Leave a phone number or an email so we can reply.")).toBeVisible(); await expect(f.getByText("Please tick the box so we may reply to you.")).toBeVisible(); await expect(f.getByLabel("Your name")).toHaveValue("Nadia");
});
test("a corporate brief opens a corporate opportunity", async ({ browser }) => {
  const p = await visitor(browser), org = `Org ${tag()}`; await p.goto("/en/business/request"); const f = p.locator("main form").first();
  await f.locator("[name=event]").selectOption("conference"); await f.locator("[name=people]").fill("80"); await f.getByText("Venue", { exact: false }).first().click();
  await f.getByLabel("Company or organisation").fill(org); await f.getByLabel("Your name").fill("Omar"); await f.getByLabel("Email", { exact: true }).first().fill(`${tag()}@example.com`); await f.locator("[name=consent]").check();
  await f.getByRole("button", { name: "Send the request" }).click(); await expect(p.getByText("We have your request.")).toBeVisible();
  const a = await visitor(browser); await signIn(a); await a.goto("/admin/corporate"); await expect(a.getByRole("link", { name: org })).toBeVisible();
});
test("journeys can be searched, filtered and compared up to four", async ({ browser }) => {
  const p = await visitor(browser); await p.goto("/en/journeys");
  const cards = p.locator("main article, main li:has(a[href*='/journeys/'])"), all = await cards.count(); expect(all).toBeGreaterThan(8);
  await p.goto("/en/journeys?q=siwa"); await expect(p.locator("main a[href$='/journeys/siwa-salt-and-sand']").first()).toBeVisible(); await expect(p.locator("main a[href$='/journeys/maldives-for-two']")).toHaveCount(0);
  await p.goto("/ar/journeys?q=" + encodeURIComponent("سيوه")); await expect(p.locator("main a[href$='/journeys/siwa-salt-and-sand']").first()).toBeVisible();
  await p.goto("/en/journeys"); const add = p.locator("main").getByRole("button", { name: /^Compare/ }); for (let i = 0; i < 4; i++) await add.first().click(); await expect(p.getByRole("region", { name: "Compare journeys" })).toContainText("4 journeys");
  await p.goto("/en/compare"); await expect(p.locator("main thead th a, main table a[href*='/journeys/']").first()).toBeVisible(); expect(await p.evaluate(() => JSON.parse(localStorage.getItem("zoya_compare") ?? "[]").length)).toBe(4);
});
test("favourites are remembered on this device", async ({ browser }) => {
  const p = await visitor(browser); await p.goto("/en/destinations/siwa"); await p.locator("main button[aria-pressed]").first().click(); await p.goto("/en/favorites"); await expect(p.locator("main a[href$='/destinations/siwa']").first()).toBeVisible();
});
test("WhatsApp links carry the journey being read", async ({ browser }) => {
  const p = await visitor(browser); await p.goto("/en/journeys/cairo-and-the-nile"); const href = await p.locator("main a[href*='wa.me']").first().getAttribute("href"); expect(decodeURIComponent(href!)).toContain("Cairo and the Nile");
});
test("the concierge answers from published content", async ({ browser }) => {
  const p = await visitor(browser); await p.goto("/en/concierge"); const box = p.locator("main textarea, main input[type=text]").first(); await box.fill("What can I do in Siwa?"); await box.press("Enter"); await expect(p.locator("main a[href*='siwa']").first()).toBeVisible();
});
test("a customer can register, sign out and sign in", async ({ browser }) => {
  const p = await visitor(browser), email = `${tag()}@example.com`; await p.goto("/en/account");
  await p.getByRole("button", { name: /create|sign up|register/i }).first().click(); const f = p.locator("main form").first(); await f.locator("[name=name]").fill("Mona"); await f.locator("[name=email]").fill(email); await f.locator("[name=password]").fill("long-password-1"); await f.locator("button:not([type=button])").click();
  await expect(p.locator("main")).toContainText("Mona"); await p.getByRole("button", { name: /sign out/i }).click(); await expect(p.locator("[name=password]")).toBeVisible();
});
test("nothing is recorded without consent, and nothing personal with it", async ({ browser }) => {
  const sent: string[] = [], no = await visitor(browser), yes = await visitor(browser, "yes"); for (const p of [no, yes]) { const who = p === no ? "no" : "yes"; await p.exposeFunction("__sent", (b: string) => sent.push(`${who} ${b}`)); await p.addInitScript(() => { const real = navigator.sendBeacon.bind(navigator); navigator.sendBeacon = (u, d) => { void (d as Blob).text().then((window as unknown as { __sent: (b: string) => void }).__sent); return real(u, d); }; }); }
  await no.goto("/en/journeys/red-sea-reset"); await yes.goto("/en/journeys/red-sea-reset"); await expect.poll(() => sent.some((x) => x.startsWith("yes") && x.includes("package_view"))).toBe(true); await no.waitForTimeout(800);
  expect(sent.filter((x) => x.startsWith("no"))).toEqual([]); expect(sent.join()).not.toMatch(/@|phone"|email/);
});
test("the language switch keeps the page", async ({ browser }) => {
  const p = await visitor(browser); await p.goto("/en/destinations/luxor"); await p.locator("a[hreflang=ar], a[lang=ar]").first().click(); await expect(p).toHaveURL(/\/ar\/destinations\/luxor/); await expect(p.locator("html")).toHaveAttribute("dir", "rtl");
});
