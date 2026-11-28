# Vercel frontend, Railway backend/PostgreSQL, Cloudinary media

Production deployment still requires explicit owner approval. New Railway services also require approval of their metered costs. Do not replace existing projects or reuse another application's database or secrets.

## Architecture and independent deployment

Before: one Next.js application rendered pages and handled Prisma queries, sessions, CMS and uploads inside Next.js routes.

After: Next.js on Vercel renders the same pages and admin interface. Server components read an explicit Railway content API. Browser requests remain on same-origin /api; a bounded Next.js proxy forwards them to the standalone TypeScript backend. Railway alone holds database and Cloudinary credentials and executes authentication, CMS, enquiries, authorization, uploads and Prisma operations. The Prisma schema and migrations are unchanged.

The backend uses standard Request/Response handlers and a Node.js HTTP server. Existing validation, product/media/CMS logic and database-backed sessions/rate limits are reused. There is no duplicate API implementation in Vercel. The only Vercel API route is the proxy.

## Environment variables

Use .env.frontend.example for Vercel and .env.backend.example for Railway. Real values belong in each provider's private environment settings, never in committed files.

| Platform     | Variable              | Purpose                                                                            |
| ------------ | --------------------- | ---------------------------------------------------------------------------------- |
| Vercel       | SITE_URL              | Exact approved frontend HTTPS origin, no trailing slash                            |
| Vercel       | BACKEND_URL           | Actual Railway HTTPS origin, no path                                               |
| Both servers | API_PROXY_SECRET      | Same cryptographically random value, at least 32 characters; never NEXT_PUBLIC_    |
| Railway only | DATABASE_URL          | Variable reference to the CTC Railway PostgreSQL service                           |
| Railway only | FRONTEND_URL          | Same approved frontend origin as SITE_URL                                          |
| Railway only | CORS_ORIGIN           | Comma-separated exact approved frontend origins; include FRONTEND_URL, no wildcard |
| Railway only | NODE_ENV              | production                                                                         |
| Railway only | STORAGE_PROVIDER      | cloudinary; local disk is rejected in production                                   |
| Railway only | CLOUDINARY_CLOUD_NAME | Owner's Cloudinary product environment                                             |
| Railway only | CLOUDINARY_API_KEY    | Private API key                                                                    |
| Railway only | CLOUDINARY_API_SECRET | Private API secret                                                                 |
| Railway only | PORT                  | Railway-injected listener port, or 4000 locally                                    |

NEXT_PUBLIC_API_URL is unnecessary because browser calls use /api. Vercel's API_PROXY_SECRET is a private server-to-server credential; it is never serialized into browser JavaScript. Vercel has no PostgreSQL connection string or Cloudinary API credentials. Sessions use random tokens stored as hashes in PostgreSQL, so there is no separate session signing key.

Generate a proxy secret with a trusted password manager or Node crypto.randomBytes(32).toString('hex'). Supply it privately to both services. Rotating it requires coordinated server updates. Backend startup validates required settings, exact CORS origins, HTTPS and Cloudinary production storage. A Vercel deployment rejects non-HTTPS BACKEND_URL values.

## Safe staging sequence

1. Confirm cost approval before creating a new CTC Railway project, an API service and PostgreSQL service. Use a dedicated staging environment. Do not modify any existing application discovered in the account.
2. Connect the tested repository branch to the new Railway API service. Use the repository root as build context and .railway/railway.ts as configuration (run Railway config plan/apply first). Dockerfile.backend builds the standalone service; /health is the readiness endpoint. The API listens on 0.0.0.0 and Railway's PORT.
3. Add PostgreSQL to the same CTC project. Select the appropriate region and configure a private DATABASE_URL reference from that service. Generate an HTTPS public domain for the API. Keep database access private except for an explicitly needed controlled administration connection.
4. Create a new Vercel project from the tested branch with automatic production deployment disabled. Set its three frontend variables for Preview. Choose Node.js 22 LTS. Use the actual preview URL as SITE_URL and the actual backend domain as BACKEND_URL. Configure the same exact frontend origin in Railway FRONTEND_URL and CORS_ORIGIN. If a preview URL changes, update these exact-origin settings; do not allow every vercel.app subdomain.
5. Set Railway's Cloudinary variables and the shared API_PROXY_SECRET. Never copy another project's credentials. Railway's pre-deploy command runs npm run release:backend, beginning with prisma migrate deploy. Optional first-run seed/account creation requires CTC_INITIALIZE_CONTENT=true; normal production deployments keep it false. No db push, reset or destructive database initialization is used.
6. For a fresh staging database only, run npm run db:seed once through a trusted Railway shell/release task. It creates missing starter content without overwriting existing records and creates no staff accounts. To run the seed from a shell in the Docker image, use node --import tsx prisma/seed.ts.
7. Create a dedicated administrator with the admin:create command through a trusted administration session, setting ADMIN_EMAIL, ADMIN_NAME and a unique ADMIN_PASSWORD privately. Remove the bootstrap password after creation. Existing development accounts are not automatically copied. The local account's password exception is not part of the production provisioning command.
8. Deploy Vercel Preview, verify real URLs and exercise the staging checklist below. Only request final production approval after staging has passed. Vercel deployment protection, if enabled, needs an owner-approved bypass for automated smoke tests; never disable it silently.

The backend production image includes OpenSSL/CA certificates, Prisma CLI for the pre-deploy migration, and tsx for trusted release/maintenance tasks. Railway configuration uses the current TypeScript IaC SDK in .railway/railway.ts; the legacy JSON configuration was removed. Variables are deliberately unmanaged by IaC and remain private in provider settings. Frontend npm run build runs next build without requiring DATABASE_URL. Backend npm run build:backend generates Prisma, typechecks and bundles dist/backend/index.js; npm run start:backend runs it independently. The Docker build copies neither .env files nor local database/upload data.

## Authentication and proxy security

Railway issues HttpOnly, Secure, SameSite=Lax, path=/ cookies with eight-hour absolute expiry and no Domain attribute. The Vercel proxy relays Set-Cookie, so the browser stores the session under the frontend host. Subsequent requests go to that same frontend origin, avoiding third-party cookie restrictions. No authentication token is stored in localStorage.

Both the proxy and backend reject state-changing requests from unapproved origins. The backend requires the server proxy credential on all data routes, authorizes every administrative endpoint, and validates roles. CORS credentials are allowed only for exact configured origins; credentialed wildcard CORS is unavailable. Direct browser calls to Railway data routes are intentionally rejected without the proxy credential. /health is the only public infrastructure route.

The proxy strips client-supplied proxy credentials/IP headers, forwards only a small header allowlist, uses Vercel's trusted client-IP header for rate limiting, times out requests and never follows redirects. Railway logs contain request IDs, paths, methods, status and latency, not cookies, request bodies, passwords or connection strings. PostgreSQL counters keep login and enquiry throttles consistent across instances. Unknown deployments fail closed rather than falling back to a local database.

## Media and data migration

Signed Cloudinary uploads are authorized on Railway. Files are validated by MIME and decoded content, bounded to 4 MB, stripped of metadata and optimized to WebP. Original company branding is also bundled as static public assets, so its initial URL works on Vercel without copying development uploads. Referenced media deletion remains protected.

A real Cloudinary authenticated account check and temporary upload/delivery/deletion check have passed locally with the owner's supplied configuration. Persistence after actual Railway/Vercel redeployment still needs staging verification.

Do not restore local development or test data over a live Railway database. For a new empty environment, use the non-overwriting seed and enter real catalogue data through admin. If the owner later requests migration of local CMS edits, use a reviewed backup/export and import plan that preserves IDs, relations and Cloudinary URLs. Local /uploads URLs must be uploaded to Cloudinary and reassigned before production; ephemeral server disks are never used for production media.

## Verification and operations

Run npm run typecheck, npm run lint, npm test, npm run build:backend, npm run build and npm run test:e2e. Browser tests run a separate frontend on port 3100 and backend on port 4100, with an isolated database ending _test. The development preview can remain on ports 3000/4000. Never point test setup at production.

Staging acceptance: verify homepage and every public page; categories/products from Railway; product details and images; staff login/logout and both roles; draft/preview/publish; media upload, replacement and deletion; hero/section order/visibility; product creation/pricing/hiding; business/footer/SEO propagation; enquiry submission/inbox/status/notes/export; direct unauthenticated denial; CSRF/CORS; all required widths; correct image delivery; no browser localhost URLs. Record the actual frontend/backend URLs and HTTP statuses.

Redeploy both services and confirm previously uploaded Cloudinary images and database edits remain available. Until that real staging check is recorded, do not claim remote persistence has been verified.

Keep PostgreSQL backups with an encrypted logical export in a separate location and a tested restore procedure. Back up Cloudinary originals and metadata. Use backward-compatible migrations and take backups before future changes. Hosting rollback does not undo database migrations or media deletion. Run the existing maintenance script privately to remove expired sessions and rate-limit windows. Set budget alerts/limits with owner-approved values; do not change billing limits or plans automatically.

## Custom domain later

After the owner purchases a domain, add it under Vercel Project Settings > Domains. Add www as needed and select a single canonical host. Enter the exact A/ALIAS/CNAME and verification records Vercel displays, preserving unrelated mail records. Wait for DNS verification and managed HTTPS certificates, then check apex/www redirects and HTTPS.

Update SITE_URL on Vercel and FRONTEND_URL/CORS_ORIGIN on Railway to the actual canonical HTTPS origin. Redeploy under the approved release process and sign in again because host-only cookies do not transfer across domains. Canonicals and sitemap URLs use SITE_URL.

Optionally add an owner-chosen backend subdomain through Railway Networking > Custom Domain, set the exact provider-supplied DNS records and wait for HTTPS, then update Vercel BACKEND_URL. Browser API calls still remain on the frontend's /api route, so the backend subdomain requires no cross-site browser cookies. No domain name or DNS target is invented here.

Official references: [Railway Dockerfiles](https://docs.railway.com/guides/dockerfiles), [pre-deploy commands](https://docs.railway.com/guides/pre-deploy-command), [Vercel domains](https://vercel.com/docs/domains/working-with-domains/add-a-domain), [Cloudinary uploads](https://cloudinary.com/documentation/upload_images).

## First-release bootstrap controls

Normal production values are CTC_INITIALIZE_CONTENT=false and CTC_CLEAN_VERIFICATION=false. For a fresh approved environment only, CTC_INITIALIZE_CONTENT=true runs the non-overwriting seed. A privately supplied ADMIN_EMAIL, ADMIN_NAME and cost-12 bcrypt ADMIN_PASSWORD_HASH create an administrator only if that email does not already exist. Remove those bootstrap variables immediately after success. No plaintext password is required in release source or logs. The deployment-verification cleanup flag is only for exact fixtures created by scripts/verify-live.mjs; it is disabled in production.

On Windows, Railway SDK evaluation may require the process-local underscore environment value to point to the actual native Railway CLI executable. This is a CLI/SDK compatibility setting, not an application credential. Use a current CLI and inspect plans before applying.
