# Deployment

Nothing has been deployed. The current zoyaeg.com stays as it is until ZOYA approves this version.

## Needs

Node 22, PostgreSQL 15 or newer, a persistent folder for uploads, HTTPS.

## Steps on a server

1. Copy `.env.example` to `.env` and fill in `NEXT_PUBLIC_SITE_URL`, `DATABASE_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `UPLOAD_DIR`.
2. `npm ci`
3. `npm run setup` (tables, starting content, first administrator)
4. `npm run build`
5. `npm start`
6. Sign in at `/admin`, change the password, remove `ADMIN_PASSWORD` from the environment.

## Rules that matter

- **Proxy header.** Sign-in limits read the first `x-forwarded-for` address. The proxy must overwrite that header, not append to it. Vercel does; for Nginx use `proxy_set_header X-Forwarded-For $remote_addr;`.
- **Uploads.** `UPLOAD_DIR` must survive a restart. On Vercel the disk doesn't, so connect object storage in `src/lib/uploads.ts` first.
- **One database.** The embedded database is for one local process only.
- **Public address.** `NEXT_PUBLIC_*` values are fixed at build time. Build again after changing them.
- **Indexing.** Search engines are blocked until “allow indexing” is switched on in Admin > Settings.
- **Backups.** Daily `pg_dump` plus the uploads folder. Test one restore before launch.

## Staging, then launch

1. Deploy to a staging address with indexing off.
2. ZOYA reviews every item in the internal content checklist.
3. Follow [seo-migration.md](seo-migration.md).
4. Point the domain, switch indexing on, send one real request through each form.
5. To go back, point the domain at the old site. Keep it running for 30 days.

## Preview on Vercel without a database

`vercel.json` runs `scripts/vercel-build.mjs`. Without `DATABASE_URL` it builds a preview from a snapshot of the published content. A notice on every page says requests are not saved, search engines are told to stay out, and there is no staff account, so the control center cannot be opened.

Set `DATABASE_URL` in the Vercel project to turn the same project into a working site: the build then creates the tables and content there. Create the administrator once from your computer with `npm run admin:create`, using the same `DATABASE_URL`.
