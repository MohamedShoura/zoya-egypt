# ZOYA Egypt 2.0

Public website in English and Arabic, control center, CRM, quotations and bookings.

## Start on your computer

Needs Node 22. No database or paid service is required: without `DATABASE_URL` an embedded one is created in `.data`.

```bash
npm ci
```
```bash
npm run setup
```
```bash
npm run dev
```

Open http://localhost:3000. `npm run setup` prints the administrator's password once; sign in at `/admin`. To choose your own, copy `.env.example` to `.env` and set `ADMIN_EMAIL` and `ADMIN_PASSWORD` first.

Stop the site before running `setup`, `db:*`, `admin:create` or `demo:*` with the embedded database: it accepts one program at a time.

Sample requests for training, marked as demo everywhere. They count in the totals while loaded, and a banner says so. Never load them on the live site:

```bash
npm run demo:add
```
```bash
npm run demo:clear
```

## Checks

```bash
npm run lint && npm run typecheck && npm test
```

Browser tests need a production build on port 3100, with a throw-away database and the administrator described in `docs/testing-report.md`.

## Where things are

| Folder | Content |
|---|---|
| `src/app/(site)` | Public pages |
| `src/app/(admin)` | Control center and its server actions |
| `src/components` | Interface parts |
| `src/lib` | Rules: leads, quotations, bookings, permissions, search |
| `src/lib/integrations` | Email, webhook, supplier interface, status list |
| `src/dict/ui.ts` | Every interface text, both languages |
| `src/content/seed` | Starting content |
| `src/db`, `drizzle` | Schema and migrations |
| `e2e`, `tests` | Tests |
| `docs` | Reports and guides |

## Maintenance

| When | What |
|---|---|
| Daily | Answer new leads; check follow-ups on the dashboard |
| Weekly | Expired offers and quotations; audit log |
| Monthly | `npm outdated`, `npm audit`, update, run all checks; restore a backup on staging |
| Each season | Prices, journeys, photos |
| When someone leaves | Disable their user in Admin > Users |

Content is edited in Admin. The seed files are used only the first time; running the seed again never overwrites edits.

Schema change: edit `src/db/schema.ts`, run `npm run db:generate`, review the SQL, then `npm run db:migrate`.

New language: add it to the locale list in `src/lib/locales.ts`, add its column to `src/dict/ui.ts` and fill the content fields.

## Documents

[Progress](docs/project-progress.md) · [Coverage and backlog](docs/feature-coverage.md) · [Sitemap](docs/sitemap.md) · [Design](docs/design-system.md) · [Integrations](docs/integrations.md) · [Deployment](docs/deployment.md) · [SEO move](docs/seo-migration.md) · [Tests](docs/testing-report.md)

The competitor research and the content checklist are internal and are not in this repository.
