import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";
const url = process.env.E2E_URL ?? "http://localhost:3100";
const exe = "/opt/pw-browsers/chromium";
/** Runs against a server you start yourself, on a throw-away database: the tests create and change records. See docs/testing-report.md. */
export default defineConfig({ testDir: "e2e", timeout: 45_000, fullyParallel: true, workers: 3, retries: 0, reporter: "list", use: { baseURL: url, launchOptions: existsSync(exe) ? { executablePath: exe } : {} } });
