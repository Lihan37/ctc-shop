# Team directory and custom domain — 30 November 2026

The updated visual design uses three spacious leadership cards, department rosters with icons and reporting guides, separate burgundy/green retail panels, and quick navigation between sections. Hover and section reveals respect reduced-motion preferences. All 22 names remain CMS-managed. Team styling is scoped in `src/components/team.css`.

The public team directory is `/our-team`, linked from the header and footer. It contains all 22 people supplied in the owner's organization chart: three leaders, five operational departments and two retail shops. Reporting levels remain visible on mobile. Initials identify people without inventing portraits. The directory uses the site's ivory, gold and green palette, with burgundy and green shop accents and reduced-motion-aware section reveals.

In Admin → Pages & homepage → Our Team, expand the team section to edit groups, names, roles, reporting levels and ordering. Save draft to review or Publish page to update the public directory. Group types control leadership, department and shop placement. Admin → Business & settings → Footer includes the editable `Developed by Eanur Rahman` credit. No Prisma schema change or destructive migration is required; content remains in the existing PostgreSQL JSON records.

The supplied roster is retained in `assets/content/team.json` as the original import reference. Editing that file does not overwrite CMS content. Subsequent edits should use admin.

## Custom domain

Canonical origin: `https://centraltradingcorporation.com`. Both apex and www were attached to the existing Vercel project. Hostinger remains the registrar and DNS provider. Vercel returned the following project-specific records; they were entered by the owner and verified:

| Type  | Name | Value                               | TTL |
| ----- | ---- | ----------------------------------- | --- |
| A     | @    | 216.198.79.1                        | 300 |
| A     | @    | 64.29.17.1                          | 300 |
| CNAME | www  | 0fbc076319549762.vercel-dns-017.com | 300 |

Vercel manages HTTPS. The www host and the original Vercel hostname redirect to the canonical apex. `SITE_URL` uses the apex for canonicals, sitemap and robots. Railway's `FRONTEND_URL` uses the apex; its exact-origin CORS list includes apex, www and the original Vercel origin during the transition. Existing PostgreSQL and Cloudinary resources are reused.

Sign in at `https://centraltradingcorporation.com/admin`; sessions are host-only, so an old vercel.app login does not transfer. No registrar credentials or DNS nameserver changes are needed. Unrelated mail records remain untouched.
