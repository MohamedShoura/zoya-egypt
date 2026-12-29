# SEO migration checklist

The old site was read on 29 December 2026. Its sitemap lists five pages: home, about, contact, terms and privacy. All have a new address, and the four that move have a redirect.

Before launch
- [ ] Compare the five pages with Search Console, in case Google still knows older addresses. Add any to `src/lib/redirects.ts`.
- [ ] Record current rankings, clicks and backlinks.
- [ ] Set `NEXT_PUBLIC_SITE_URL=https://zoyaeg.com` and build.
- [ ] Review titles and descriptions in both languages in Admin.

Old and new addresses

| Old | New |
|---|---|
| `/` | `/en` or `/ar`, by browser language |
| `/about` | `/en/about` |
| `/contact` | `/en/contact` |
| `/privacy-policy` | `/en/privacy` |
| `/terms-of-use` | `/en/terms` |

The old services were sections of the home page, without addresses of their own.

Launch day
- [ ] Turn on indexing in Admin > Settings.
- [ ] Check `/robots.txt` and `/sitemap.xml` on the live address.
- [ ] Submit the sitemap in Search Console.
- [ ] Test every redirect: one step, status 308.

After launch
- [ ] Weekly for six weeks: missing pages, clicks, coverage in both languages.
- [ ] Update links on Facebook, Instagram, LinkedIn and Google Business Profile.
