# Vercel / Railway migration plan

The initial audit found one Next.js application with Prisma queries in server-rendered pages and Next-specific cookie helpers in API routes. No Git repository or existing production service is configured in this folder. Vercel CLI access is authenticated; Railway and GitHub access are being checked. No paid resources or production deployment are authorized.

1. Preserve the Prisma schema, migrations, validated CMS document shape, design and business logic.
2. Move the current API handlers, database client, storage adapter and session services to a standalone TypeScript HTTP backend. Replace only framework-specific request/cookie integration.
3. Expose explicit read-only published-content endpoints. Draft previews and all administrative reads/writes retain authentication and role checks.
4. Have Next.js server components fetch the Railway API instead of PostgreSQL. Keep browser calls on `/api/...` through a bounded, same-origin Vercel proxy with a server-only shared credential. Forward host-only session cookies without using browser token storage.
5. Validate exact frontend origins and CSRF at both boundaries. Require the trusted proxy on backend data endpoints, preserve distributed PostgreSQL throttling, and forward client IP only from the trusted proxy.
6. Add independent builds, backend Docker/Railway configuration, health checks, environment templates and deployment instructions. Cloudinary secrets and database credentials belong only to Railway.
7. Run existing workflows against the split architecture in an isolated database, plus direct backend/proxy security and no-database frontend-build checks. Commit reusable changes after checks pass.
8. Deploy a new staging environment only when access and cost authorization permit. Verify real URLs, cloud persistence and authentication before seeking production approval. Do not replace an existing service or reset/migrate live data implicitly.

This initial plan is now complete. The owner subsequently approved paid resources and production publication; verified release details are in DEPLOYMENT-STATUS.md.
