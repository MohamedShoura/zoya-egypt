# Integrations and interfaces

The admin page **Integrations** shows this list with live status. “Connected” appears only for something the server has really reached.

| Provider | Status now | What it does here | What is needed |
|---|---|---|---|
| PostgreSQL | Connected | All data | `DATABASE_URL` for a hosted database |
| WhatsApp links | Configured | Opens WhatsApp with an editable message | Confirm the number |
| Email (SMTP, Gmail included) | Pending Credentials | New-request notice to sales | `SMTP_URL`, `MAIL_FROM`, `MAIL_TO_SALES` |
| n8n or CRM webhook | Pending Credentials | Signed copy of each request | `LEAD_WEBHOOK_URL`, `LEAD_WEBHOOK_SECRET` |
| Claude (concierge) | Pending Credentials | Free conversation; a guided version runs without it | `ANTHROPIC_API_KEY` |
| GA4, Tag Manager, Meta Pixel | Pending Credentials | Load only after consent | The three public IDs |
| WhatsApp Business Platform | Pending Credentials, not built | Templates and inbox | Meta business verification, a number, templates |
| Google Calendar | Pending Credentials, not built | Follow-ups download as calendar files today | Google OAuth client |
| Meta Conversions API | Pending Credentials, not built | – | Token and a privacy decision |
| Payment gateway | Pending Supplier Approval, not built | No page takes payment | Merchant contract |
| RateHawk, TBO, WebBeds, GTBeds, Infinity Bookings, Amadeus | Pending Supplier Approval | Interface only; nothing is requested or shown | Signed agreement and official documentation |
| Google Maps | Unavailable by choice | The site draws its own maps | Nothing |

Before planning on Amadeus self-service, check its current status with Amadeus: the research flags it as being withdrawn.

## Lead webhook

`POST` JSON to `LEAD_WEBHOOK_URL`, 8-second limit, header `x-zoya-signature`: HMAC-SHA256 of the raw body, hex, keyed with `LEAD_WEBHOOK_SECRET`. In n8n, compute the same value over the raw body and reject a mismatch. A failed delivery never blocks the customer's request.

## Adding a supplier

1. Write `src/lib/integrations/<name>.ts` from the provider's own documentation, implementing `SupplierAdapter` in `suppliers.ts` (`isReady`, `search`, `verify`).
2. Keep keys in environment variables on the server.
3. Add it to `SUPPLIERS`.
4. Re-price with `verify` before anything is promised.

Until one adapter is ready, search tabs for hotels and flights say they are quotation requests.

## HTTP addresses

| Address | Access | Purpose |
|---|---|---|
| `GET /api/health` | Public | `{"ok":true}` when the database answers |
| `POST /api/events` | Consent cookie required | Anonymous event names and slugs |
| `GET /{locale}/journeys/{slug}/pdf` | Public | Journey PDF |
| `GET /{locale}/plan/{token}` and `/pdf` | Private link, noindex | Trip summary |
| `GET /{locale}/quote/{token}` and `/pdf` | Private link, noindex | Customer quotation, no costs |
| `GET /admin/quotes/{id}/pdf` | Staff | Quotation PDF |
| `GET /admin/leads/{id}/ics` | Staff | Follow-up calendar file |
| `GET /admin/analytics/subscribers` | Staff with permission | Newsletter CSV |

Everything else is written through Next.js Server Actions, which check role and input on the server.

## Events

WhatsApp click, phone call, package view, comparison, quote request, form submission, trip builder start and finish, corporate enquiry, PDF download. Confirmed bookings are counted in the CRM, not sent to analytics. Names, emails, phones and messages are never sent.
