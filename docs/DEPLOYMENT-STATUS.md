# CTC split-deployment handoff

## Current outcome

The migration is implemented and verified locally. A remote staging deployment has **not** been created. New Railway resources would add metered usage and require owner approval under the deployment brief. Existing Railway projects were inspected read-only and left unchanged.

| Requested item          | Verified status                                                                                                                                     |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Before architecture     | One Next.js application with direct Prisma queries and Next-specific API/session handlers                                                           |
| After architecture      | Vercel Next.js UI/server rendering plus same-origin API proxy; standalone Railway TypeScript backend; unchanged PostgreSQL schema; Cloudinary media |
| Frontend deployment URL | Not deployed; no URL claimed                                                                                                                        |
| Backend deployment URL  | Not deployed; compiled local backend health check returned HTTP 200                                                                                 |
| Railway PostgreSQL      | Not provisioned; existing local PostgreSQL and data preserved                                                                                       |
| Cloudinary              | Authenticated account read HTTP 200; real signed upload, delivery HTTP 200 and deletion passed; temporary test asset removed                        |
| Authentication          | Split-service browser login/logout, expiry-cookie policy, CSRF, proxy authentication and Admin/Editor access verified locally                       |
| Git destination         | Owner-supplied Lihan37/ctc-shop repository; staging/railway-split branch                                                                            |
| Production              | No deployment or production-service replacement performed; separate explicit production approval remains required                                   |

## Checks performed

- TypeScript for frontend, backend and test sources: passed.
- ESLint with zero warnings: passed.
- Unit tests: 20 passed.
- Browser scenarios across the split frontend/backend: all 4 passed. These cover publishing/drafts/previews, section visibility/order, catalogue creation and images, pricing, product hiding, enquiries and notes, global settings/SEO, media validation/reference protection, direct backend denial, exact-origin CORS/CSRF, roles, logout and mobile/desktop layouts.
- Backend production bundle: built and launched independently; /health returned HTTP 200 with a real PostgreSQL query.
- Frontend production build: passed with DATABASE_URL explicitly empty.
- Local UI remained available on port 3000 after the missing database import was corrected. Its API is on port 4000. Test ports 3100/4100 use an isolated _test database.

Remote URL, remote upload persistence across redeployment, final DNS/HTTPS and live Railway PostgreSQL verification are pending actual staging provisioning; local checks are not represented as remote deployment checks.

## Principal files

- backend/src/index.ts and app.ts: standalone HTTP listener, health route, routing, structured logs, CORS and security boundary.
- backend/src/handlers/: reused CMS/authentication/enquiry operations and explicit published-content API.
- backend/src/lib/: existing Prisma/storage logic plus request-based session handling and production environment validation.
- src/app/api/[...path]/route.ts: same-origin, header-allowlisted Vercel proxy. The old Next.js business API handlers were extracted rather than duplicated.
- src/lib/backend.ts, api-types.ts, content.ts and auth.ts: typed server-side HTTP reads/session lookup; frontend has no database imports.
- Public pages, section renderer and sitemap: existing design now reads the backend API.
- Dockerfile.backend, railway.json, vercel.json and separate TypeScript/build configurations: independent deployment artifacts and safe pre-deploy migration command.
- .env.frontend.example and .env.backend.example: platform-specific configuration; real credentials remain ignored.
- tests/, playwright.config.ts and docs/: split-service verification and deployment/domain guidance.

The Prisma schema, migration history, existing design, original logo, CMS content formats and current development data were preserved.

## Remaining approval and rollout

The concrete proposal is a **new CTC staging project** containing one Railway API service and one Railway PostgreSQL service, with Cloudinary using the supplied account and a new Vercel preview project. Railway has metered billing; no monthly amount is guaranteed and no budget limit or paid plan has been changed. Approve that resource creation before provisioning. Nothing will be deployed over the other applications found in the account.

After approval: provision the isolated staging database, configure private variables, apply prisma migrate deploy, run the non-overwriting seed only for the fresh database, create a dedicated administrator, deploy both services, verify real URLs and repeat acceptance checks. Only then request final production approval.

For the full variable checklist, rollout procedure, Cloudinary handling, backups and future custom-domain/SSL/cookie changes, see DEPLOYMENT.md. The final chat handoff supplies the actual tested Git commit hash and push result.
