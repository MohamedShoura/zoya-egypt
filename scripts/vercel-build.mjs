/* Build on Vercel. With DATABASE_URL: migrate, seed, build. Without it: a preview with a content snapshot. */
import { execSync } from "node:child_process";
const run = (cmd, env = {}) => execSync(cmd, { stdio: "inherit", env: { ...process.env, ...env } });
if (process.env.DATABASE_URL) run("npx tsx scripts/db.ts migrate seed");
else run("npx tsx scripts/db.ts migrate seed snapshot", { EMBEDDED_DB_DIR: `/tmp/zoya-preview-${Date.now()}` });
run("npx next build");
