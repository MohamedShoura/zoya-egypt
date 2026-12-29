import { expect, type Browser, type Page } from "@playwright/test";
export const ADMIN = { email: process.env.E2E_ADMIN_EMAIL ?? "admin@zoya.local", password: process.env.E2E_ADMIN_PASSWORD ?? "e2e-password-1234" };
/** Each visitor gets their own address, so the rate limiter treats tests as different people. */
export async function visitor(browser: Browser, consent: "yes" | "no" = "no", options: object = {}) {
  const ip = Array.from({ length: 4 }, () => 1 + Math.floor(Math.random() * 250)).join(".");
  const c = await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": ip }, ...options });
  await c.addCookies([{ name: "zoya_consent", value: consent, url: process.env.E2E_URL ?? "http://localhost:3100" }]);
  return c.newPage();
}
export async function signIn(p: Page, who = ADMIN) {
  await p.goto("/admin/login");
  await p.getByLabel("Email").fill(who.email);
  await p.getByLabel("Password").fill(who.password);
  await p.getByRole("button", { name: "Sign in" }).click();
  await expect(p).not.toHaveURL(/login/);
}
export const tag = () => `T${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`;
