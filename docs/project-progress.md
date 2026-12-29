# Project progress

Updated 29 December 2026.

| Phase | State |
|---|---|
| 1 Competitor intelligence | Done from the dashboard; seven home pages re-checked live |
| 2 Brand and design system | Done |
| 3 Architecture | Done. Unconfirmed services are switched off |
| 4 Homepage | Done, 13 sections |
| 5 Signature features | Done, 8 of 8 |
| 6 Journey pages | Done |
| 7 Control center | Done; see coverage for the parts that are partial |
| 8 Integrations | Prepared; each waits for credentials or a contract |
| 9 Languages | English and Arabic done |
| 10 Architecture and security | Done |
| 11 SEO and tracking | Done; all five old pages have a new address |
| 12 Mobile | Done |
| 13 Quality checks | Done; see testing-report.md |
| 14 Deliverables | Done |

## Decisions worth remembering

- Prices show only after someone ticks “price checked”.
- A lead becomes “Confirmed” only through a booking whose suppliers are confirmed.
- A booking opens only from a quotation the customer approved.
- Costs and margins are visible to administrators, managers and nobody else.
- Analytics run only after consent and never receive personal data.
- Arabic fonts are served from `public/fonts`, so only Arabic pages preload them.
- No loading screen on the public site: it made the footer jump and turned missing pages into status 200.

## Next, in order

1. ZOYA completes the first block of the internal content checklist.
2. Prices on five journeys.
3. Compare the redirect list with Search Console.
4. Staging, review, launch: [deployment.md](deployment.md).
5. Backlog in [feature-coverage.md](feature-coverage.md).
