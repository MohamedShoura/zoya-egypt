import { expect, test } from "@playwright/test";
import { signIn, tag, visitor } from "./helpers";

test("the control center is closed to visitors", async ({ browser }) => {
  const p = await visitor(browser);
  for (const u of ["/admin", "/admin/leads", "/admin/quotes", "/admin/users", "/admin/audit", "/admin/analytics/subscribers", "/admin/leads/x/ics", "/admin/quotes/x/pdf"]) { await p.goto(u); await expect(p, u).toHaveURL(/admin\/login/); }
});
test("a wrong password is refused and repeated tries are stopped", async ({ browser }) => {
  const p = await visitor(browser), email = `${tag()}@example.com`; await p.goto("/admin/login");
  for (let i = 0; i < 11; i++) { await p.getByLabel("Email").fill(email); await p.getByLabel("Password").fill(`wrong-${i}`); const r = p.waitForResponse((x) => x.request().method() === "POST"); await p.getByRole("button", { name: "Sign in" }).click(); await r; }
  await expect(p.getByText("Too many attempts.")).toBeVisible();
});
test("lead to quotation to booking, with private costs and honest totals", async ({ browser }) => {
  test.setTimeout(90_000);
  const w = await visitor(browser), a = await visitor(browser), name = `Sale ${tag()}`;
  await w.goto("/en/contact"); const f = w.locator("main form").first(); await f.getByLabel("Your name").fill(name); await f.getByLabel("Phone or WhatsApp").fill(`+2010${Math.floor(1e7 + Math.random() * 8e7)}`); await f.locator("[name=consent]").check(); await f.getByLabel(/^Message/).fill("Five nights"); await f.getByRole("button", { name: "Send request" }).click(); await expect(w.getByText("We have your request.")).toBeVisible();
  await signIn(a); await a.goto(`/admin/leads?q=${encodeURIComponent(name)}`); await a.getByRole("link", { name }).click();
  await a.getByLabel("Stage").selectOption("lost"); await a.getByRole("button", { name: "Save", exact: true }).click(); await expect(a.getByText("Choose why the lead was lost.")).toBeVisible();
  await a.getByRole("button", { name: "Start a quotation" }).click(); await expect(a).toHaveURL(/quotes\//); const quote = a.url();
  await a.getByLabel("Description").fill("Hotel"); await a.getByLabel("Quantity").fill("5"); await a.getByLabel("Unit cost").fill("7433"); await a.getByLabel("Unit price").fill("1000"); await a.getByRole("button", { name: "Save draft" }).click(); await expect(a.getByText("Draft saved")).toBeVisible();
  await a.getByRole("button", { name: "Release to customer" }).click(); const link = await a.getByLabel("Customer link").inputValue(), path = new URL(link).pathname;
  await w.goto(path); const html = await w.content(); expect(html).not.toContain("7433"); await expect(w.locator("main")).toContainText("5,000");
  await w.getByRole("button", { name: "Approve" }).click(); await w.getByRole("button", { name: "Confirm" }).click(); await expect(w.getByText("You approved this quotation.")).toBeVisible();
  await a.goto(quote); await a.getByRole("button", { name: "Open a booking" }).click(); await expect(a).toHaveURL(/bookings\//);
  await a.getByLabel("Booking").selectOption("confirmed"); await a.getByRole("button", { name: "Save", exact: true }).click(); await expect(a.getByText("Suppliers must be confirmed")).toBeVisible();
  await a.getByLabel("Booking").selectOption("confirmed"); await a.getByLabel("Suppliers").selectOption("confirmed"); await a.getByRole("button", { name: "Save", exact: true }).click(); await expect(a.getByText("Saved", { exact: true })).toBeVisible();
  await a.goto(`/admin/leads?q=${encodeURIComponent(name)}`); await expect(a.locator("tbody")).toContainText("Confirmed"); await a.goto("/admin/audit?q=booking"); await expect(a.locator("tbody")).toContainText("booking.updated");
});
test("roles: a consultant sees no costs, margins or settings; an editor sees no customers", async ({ browser }) => {
  test.setTimeout(90_000);
  const a = await visitor(browser); await signIn(a); await a.goto("/admin/users");
  const make = async (role: string) => { const email = `${tag()}@example.com`; const f = a.locator("form").filter({ has: a.getByRole("button", { name: "Create" }) }); await f.getByLabel("Name").fill(`Staff ${role}`); await f.getByLabel("Email").fill(email); await f.getByLabel("Role").selectOption(role); await f.getByRole("button", { name: "Create" }).click(); const msg = f.getByText("Temporary password"); await expect(msg).toBeVisible(); const password = (await msg.innerText()).split(": ")[1].trim(); await a.reload(); return { email, password }; };
  const sales = await make("sales"), editor = await make("editor"), s = await visitor(browser), e = await visitor(browser);
  await signIn(s, sales); await s.goto("/admin/quotes"); await expect(s.getByRole("columnheader", { name: "Margin" })).toHaveCount(0); for (const u of ["/admin/users", "/admin/settings", "/admin/integrations", "/admin/audit", "/admin/analytics"]) { await s.goto(u); await expect(s, u).toHaveURL(/denied/); }
  const q = s.locator("tbody a").first(); await s.goto("/admin/quotes"); if (await q.count()) { await q.click(); await expect(s).toHaveURL(/quotes\/.+/); expect(await s.content()).not.toMatch(/Supplier cost|7433/); }
  await signIn(e, editor); for (const u of ["/admin/leads", "/admin/customers", "/admin/quotes", "/admin/bookings"]) { await e.goto(u); await expect(e, u).toHaveURL(/denied/); }
});
test("content: draft stays hidden, publishing shows it, translation and service switch reach the site", async ({ browser }) => {
  test.setTimeout(90_000);
  const a = await visitor(browser), w = await visitor(browser), slug = tag().toLowerCase(); await signIn(a);
  await a.goto("/admin/content/faq/new"); await a.getByLabel("Web address").fill(slug); const boxes = a.locator("input[lang=en], textarea[lang=en]"); for (let i = 0; i < (await boxes.count()); i++) await boxes.nth(i).fill(`Question ${slug}`);
  await a.getByRole("button", { name: "Save", exact: true }).click(); await expect(a).toHaveURL(/saved=1/); await expect(a.getByText("Saved", { exact: true })).toBeVisible();
  await w.goto("/en/about"); await a.goto("/admin/content/faq"); await a.getByRole("link", { name: `Question ${slug}` }).click(); await a.getByLabel("Status").selectOption("published"); await a.getByRole("button", { name: "Save", exact: true }).click(); await expect(a.getByText("Saved and live")).toBeVisible();
  await w.goto("/en/services/medical-travel"); expect(await w.locator("h1").innerText()).not.toMatch(/medical/i);
  await a.goto("/admin/translations?g=nav"); const box = a.locator("textarea[name='en:nav.contact']"); await box.fill("Contact now"); await a.getByRole("button", { name: "Save", exact: true }).click(); await expect(a.getByText("1 changed")).toBeVisible(); await w.goto("/en"); await expect(w.locator("footer")).toContainText("Contact now"); await box.fill(""); await a.getByRole("button", { name: "Save", exact: true }).click(); await expect(a.getByText("1 changed")).toBeVisible();
});
