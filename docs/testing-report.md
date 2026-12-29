# Testing report

Measured on 29 December 2026 against the production build (`next build`, `next start`) and PostgreSQL 16, on a freshly seeded database.

## Results

| Check | Result |
|---|---|
| Production build | Passes |
| Type check | 0 errors |
| Lint | 0 errors, 3 warnings (image `alt` in the PDF template; PDF images take no `alt`) |
| Unit tests | 32 of 32 |
| Browser tests | 30 of 30 |
| Known vulnerabilities in dependencies (`npm audit --omit=dev`) | 0 |

## What the browser tests cover

- Every internal link, in English and Arabic: page answers, one main heading, metadata, working images.
- Sideways scroll and script errors at 375, 390, 430, 768, 1024, 1440 and 1920 px.
- Automated accessibility rules (axe) on public pages in both languages and in the control center.
- Menus by keyboard and on a phone.
- Trip builder: ten steps, saved request, PDF, and the lead in the CRM.
- Corporate brief, form errors, search, filters, comparison of four, favourites, WhatsApp text, concierge, customer account, language switch.
- No analytics without consent, and no personal data with it.
- Control center closed to visitors; repeated wrong passwords are stopped.
- Lead, quotation, customer approval, supplier confirmation, booking, dashboard totals.
- Consultants cannot see costs or margins; editors cannot see customers.
- Draft and publish, translation edits, service switches.

## Lighthouse

Indexing was switched on for the measurement. It is off by default, which lowers the SEO score to about 69 until launch.

| Page | Device | Performance | Accessibility | Best practices | SEO |
|---|---|---|---|---|---|
| Home EN | Phone | 99 | 100 | 100 | 100 |
| Home AR | Phone | 97 | 100 | 100 | 100 |
| Home EN | Desktop | 100 | 100 | 100 | 100 |
| Home AR | Desktop | 100 | 100 | 100 | 100 |
| Journey EN | Phone | 100 | 100 | 100 | 100 |
| Journey EN | Desktop | 100 | 100 | 100 | 100 |
| Luxor EN | Phone | 100 | 100 | 100 | 100 |
| Journeys AR | Phone | 96 | 100 | 100 | 100 |
| Contact AR | Phone | 94 | 100 | 100 | 100 |
| Trip builder EN | Phone | 90 | 100 | 100 | 100 |

These are laboratory scores from the same machine as the server. Real hosting will differ.

## Fixed during testing

- Staff could be locked out by their own successful sign-ins.
- A loading screen made the footer jump on desktop.
- Arabic fonts loaded late.
- The consent notice appeared late.
- The quotation page was too wide on phones.
- The “Ask ZOYA” button covered the hero caption on phones.

## Not tested

- The concierge with Claude: no key was available. The guided concierge was tested.
- E-mail delivery, analytics accounts and the outgoing webhook against real services.
- Real iPhones, Safari and Firefox; tests ran in Chromium.
- Screen readers by a person. Automated rules find only part of the problems.
- Heavy traffic.
- Arabic text has not been reviewed by a second native reader.
- On Arabic Contact, text moves slightly while fonts load (layout shift 0.14; the good limit is 0.1).

## Run it again

Use a throw-away database: the tests write leads and bookings, and they change content.

```bash
npx tsx scripts/db.ts migrate seed admin
```

```bash
npm run build
```

```bash
npm run start -- -p 3100
```

```bash
npm run test:e2e
```

Set `DATABASE_URL`, `ADMIN_EMAIL` and `ADMIN_PASSWORD` for the first three. The tests read `E2E_URL`, `E2E_ADMIN_EMAIL` and `E2E_ADMIN_PASSWORD`. Sign-in limits last 15 minutes, so wait or empty the `rate_limits` table between repeated runs.
