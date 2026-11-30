# CTC production deployment ? 29 November 2026

**30 November update:** The canonical website is now https://centraltradingcorporation.com. The supplied 22-person team directory is live at /our-team, and the editable footer credit reads Developed by Eanur Rahman. Apex/www DNS, HTTPS, redirects and custom-domain admin login are verified. See [team and domain handoff](TEAM-AND-DOMAIN.md). The original Vercel URL redirects to the custom domain.

## Verified live services

| Item                | Result                                                                                                                        |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Website             | https://ctc-shop.vercel.app                                                                                                   |
| Admin interface     | https://ctc-shop.vercel.app/admin                                                                                             |
| Backend readiness   | https://ctc-shop-api-production.up.railway.app/health ? HTTP 200                                                              |
| Railway project     | ctc-shop, project 18183f0f-1f0b-4ed5-a08f-83f92a968e27                                                                        |
| Railway environment | production; promoted in place after staging passed                                                                            |
| PostgreSQL          | PostgreSQL 18 on Railway, private service connection and persistent volume; Prisma migrations applied without reset           |
| Media               | Cloudinary authenticated uploads and delivery verified on the live services                                                   |
| Authentication      | Requested administrator exists; browser login/logout, HttpOnly/Secure/SameSite=Lax cookies and unauthorized API denial passed |
| GitHub              | https://github.com/Lihan37/ctc-shop                                                                                           |
| Domain              | Vercel-managed HTTPS domain active; owner custom domain remains optional and unpurchased                                      |

The owner explicitly approved production deployment on 29 November 2026 after the initial cost-approval gate. No existing non-CTC project or database was changed. The empty default environment was labeled reserved, and the verified staging environment was renamed production. This reuses one API/PostgreSQL pair instead of creating a second running database. The temporary staging frontend now redirects to production.

## Before and after

Before: Next.js rendered all pages and directly handled Prisma, staff sessions, CMS and media operations.

After: Vercel hosts the unchanged premium Next.js interface and server rendering, plus a bounded same-origin proxy. A standalone TypeScript service on Railway owns authentication, role authorization, CMS, enquiries, media and all PostgreSQL access. Cloudinary credentials and DATABASE_URL are held only by Railway; Vercel holds the backend origin and a private proxy credential. Browser requests use the frontend's /api path and never store session tokens in localStorage.

## Checks completed

- TypeScript, ESLint, 20 unit tests and both independent production builds passed.
- All 4 local browser scenarios passed against the split architecture and isolated PostgreSQL test database.
- Real staging acceptance covered all public pages; administrator login; hero publication; product/category creation; product detail and hidden-price protection; Cloudinary upload and delivery; visitor enquiry, inbox, notes and status; global/footer updates; authorization; all seven required viewport widths; mobile menu; logout; and browser runtime errors.
- Production acceptance passed public pages/logo, database health, unauthenticated denial, secure administrator login/logout, all seven viewport widths, mobile navigation and absence of browser runtime errors.
- Production sitemap and robots returned HTTP 200 with production canonical URLs and no localhost addresses.
- The Cloudinary image uploaded during staging remained available with HTTP 200 after the backend production redeployment; its database media record was retained.
- Two explicitly labeled staging product/category/enquiry fixture sets were removed before production acceptance. Real seed content, company details and the administrator were retained. Bootstrap account variables were removed, one-time initialization and cleanup were disabled, and the temporary SSH key was revoked and its files removed.

The original logo, design, database models and migration history were preserved. No stock, testimonials, prices or achievements were fabricated. The online catalogue remains ready for real product entry. The unconfirmed business phone/WhatsApp remains editable; invalid WhatsApp links are suppressed. Privacy content remains a draft for owner review; its public footer link is hidden until publication.

## Source changes and release configuration

- backend/src/: extracted, reused TypeScript API handlers, authentication/session services, published-content API, health route, structured logs and strict production validation.
- src/lib/backend.ts, content.ts, auth.ts and api-types.ts: typed HTTP integration without frontend database access.
- src/app/api/[...path]/route.ts: same-origin proxy with CSRF/origin checks and a header allowlist.
- Existing public page renderers and sitemap: now read Railway instead of Prisma.
- Dockerfile.backend: separate Node.js 22 backend image, OpenSSL/CA certificates and private release tooling.
- .railway/railway.ts: current Railway IaC; replaces the deprecated railway.json. Its named partial manages only the CTC API and leaves variables to provider settings.
- scripts/release.ts: safe migrations and explicitly gated first-release initialization; no account overwrite. One-time cleanup targets only exact deployment-test markers.
- scripts/verify-live.mjs: configurable live browser acceptance runner; credentials are supplied privately, never hardcoded.
- vercel.json: Next.js deployment and Singapore function region, matching the Railway API region.
- Separate environment examples, deployment documentation, tests and Git ignore rules.

The final handoff supplies the actual Git commit hash. No service credentials are in the repository. Operations-generated reports and private deployment state remain ignored locally.

## Environment and custom-domain handoff

The complete variable matrix and future DNS/HTTPS/redirect procedure are in DEPLOYMENT.md. For a future custom domain, add the owner-purchased hostname in Vercel, use the exact DNS records it returns, choose the canonical www/non-www host and wait for HTTPS. Update SITE_URL on Vercel and FRONTEND_URL/CORS_ORIGIN on Railway together, redeploy, and sign in on the new host. BACKEND_URL can remain the verified Railway HTTPS endpoint. No additional domain purchase or paid-plan upgrade was performed.

Remaining owner inputs are real catalogue photography/specifications, a corrected business number, privacy-policy review, and a custom domain if desired. These are content/domain inputs; the deployed application, database, CMS and enquiry workflow are functional.
