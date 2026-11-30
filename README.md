# Central Trading Corporation

Live website: https://centraltradingcorporation.com · [Team and domain handoff](docs/TEAM-AND-DOMAIN.md).

Premium, full-width B2B footwear website and authenticated CMS. Next.js 16 App Router, React 19, TypeScript, Tailwind 4, PostgreSQL, Prisma 7 and Cloudinary-ready media storage. This is an enquiry catalogue: there is no checkout or payment processing.

## Run locally

Use Node.js 22 LTS (22.17 or newer), npm and Windows/macOS/Linux. PowerShell users should invoke `npm.cmd` if execution policy blocks `npm.ps1`.

```powershell
npm.cmd ci
npm.cmd run db:local
```

Keep that terminal open. The local helper runs **real PostgreSQL 18** on loopback port 55432, initializes a persistent ignored `.local-db` directory and generates random local credentials. It creates an ignored `.env` only when none exists. It does not create paid services or modify your system PostgreSQL installation. Stop with Ctrl+C. Restarting reuses the database.

In a second terminal:

```powershell
npm.cmd run db:generate
npm.cmd run db:migrate
npm.cmd run db:seed
npm.cmd run dev:backend
# In another terminal:
npm.cmd run dev
```

Visit `http://127.0.0.1:3000` and `/admin`. Use `127.0.0.1`, matching `SITE_URL`, for same-origin validation. To use an existing PostgreSQL installation instead, copy `.env.example` to `.env`, set `DATABASE_URL` and skip `db:local`. Docker is optional; a local Docker engine was unavailable during project setup.

## Create the first administrator

No account or password is hardcoded or seeded. Set `ADMIN_EMAIL`, `ADMIN_NAME` and `ADMIN_PASSWORD` in your private local environment or ignored `.env`. Use a unique password with at least 14 characters and at most 72 UTF-8 bytes. Then:

```powershell
npm.cmd run admin:create
```

Remove `ADMIN_PASSWORD` afterward. Sign in at `/admin/login`. Admins can create further Admin or Editor accounts in Users & roles. Editors can manage content, media and enquiries; only Admins manage global settings, users and audit logs. Updating an existing account revokes its sessions. Public registration is disabled.

## Content and supplied assets

The initial pages and six requested footwear categories are database seed records and fully editable. Seed execution is repeatable and preserves existing edits. Products are intentionally empty until actual catalogue information is entered. Reference photographs are marked as such. No prices, stock, testimonials, achievements, email address, history or partnerships are invented.

The supplied original CTC logo is preserved in `assets/brand/ctc-logo-original.png`. An optimized WebP and favicon are bundled under `public/brand/` and selected in the local site settings. You can replace them through Business & site settings. The public theme pairs the crest's gold and olive with ivory, sage and restrained copper accents. Homepage motion includes headline reveals, image parallax, staggered sections and cards, hover transitions and a reading-progress indicator; reduced-motion preferences disable physical motion.

The administrator requested for the current local installation was provisioned directly in its development database. Its credentials are not part of source code or seed data. Fresh installations still require the account setup command above.

The supplied number `018064130069` is kept in settings for correction; its invalid format suppresses call and WhatsApp links. No replacement number is invented. The map link stays blank until the exact location is verified. Privacy content is a draft requiring business review before publishing. No legal enquiry terms are invented.

## CMS guide

1. **Pages & homepage:** Edit Home or any other page. Expand a section to edit copy, image, button, links and template options. Use up/down controls to change section order, visibility toggles to hide it, or add a validated section type. Hero options include separate desktop/mobile images, alignment and overlay. Product/category/gallery sections allow selected records.
2. **Save draft / Preview / Publish:** Save draft preserves the live published version. Preview saved draft opens an authenticated page excluded from search. Publish page atomically replaces the published document. The public page reads that document on the next request. Archiving makes a page unavailable publicly. Core page slugs cannot be changed; new custom pages use a single URL segment.
3. **Products:** Choose a category, enter supplied details, add and order multiple photographs, specify optional key/value specifications and SEO, then choose Draft or Published. Price modes are Hide, Price on enquiry and Show in BDT; visible pricing requires a value. Archive removes a product from all public listings and its detail URL. Editing its status can restore it.
4. **Categories:** Edit cover, description, order, visibility, feature flag and SEO. Hidden categories also hide their products. Categories containing products cannot be deleted; move products first or hide the category.
5. **Gallery:** Add library images with captions, alt text, category, order, visibility and feature flag. Public visitors can filter and use the keyboard-accessible image lightbox.
6. **Media:** Upload JPEG, PNG, WebP or AVIF files up to 4 MB with required descriptive alt text. The server verifies and optimizes each image to WebP. Tags support search. To replace an image, upload a new one, choose it in the editor and publish the page. Delete an old asset only after removing all draft and published references. Copy a reusable URL from its media card when needed.
7. **Enquiries:** Search or filter the inbox, open an enquiry, mark it read, set New/Contacted/Follow-up/Closed, add a private note and save. CSV export includes up to 10,000 matching records and escapes spreadsheet formula prefixes. No enquiry API is public except validated submission.
8. **Business & site settings:** Change address, corrected phone/WhatsApp, Facebook, verified map link, logo/favicon, announcement, navigation and footer. Save global settings updates all relevant public surfaces immediately. These global settings are live edits rather than page drafts.
9. **Audit logs:** Review actor IDs, action, resource and timestamp for administrative changes and logins. Visitor analytics are not invented or displayed.

Media URLs should come from the library, Cloudinary, the configured S3 host, or the existing Unsplash reference host. Add any new trusted external image hostname to `next.config.ts` and redeploy before using it with optimized public images.

## Verification

```powershell
npm.cmd run typecheck
npm.cmd run lint
npm.cmd test
npm.cmd run build
npm.cmd run test:e2e
```

The browser suite requires a Playwright Chromium installation (`npx.cmd playwright install chromium` if absent), running local PostgreSQL, and the development server port 3000 available. It creates a **separate database ending `_test`** on the local server and applies the same migrations and seed. For remote testing, explicitly set a separate disposable `TEST_DATABASE_URL` ending `_test`. Never point tests at production. Account passwords are generated at runtime and never appear in committed files. Browser tests exercise draft/publish, media, product/category creation, product gallery/price/visibility, enquiry submission/notes/status, settings and SEO propagation, auth/CSRF/RBAC, keyboard controls and overflow at the seven requested widths. Reports are ignored under `playwright-report` and `test-results`.

Read [deployment instructions](docs/DEPLOYMENT.md), [architecture and boundaries](docs/IMPLEMENTATION.md) and [verification results](docs/VERIFICATION.md) before launch. Production services are configured; actual catalogue assets and confirmed business contact details remain owner inputs. The split deployment uses a Vercel frontend/proxy and a standalone Railway backend with Railway PostgreSQL. Backend and frontend environment templates are separate. Production is live at https://ctc-shop.vercel.app with its API on Railway and persistent Cloudinary media. See docs/DEPLOYMENT-STATUS.md for verified endpoints and release results.
