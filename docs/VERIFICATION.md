# Verification

Verification is performed locally against real PostgreSQL. Production services are not provisioned and no deployment is authorized yet.

The unit suite covers phone normalization, invalid WhatsApp suppression, unsafe links, section schema boundaries, spam honeypot and price visibility validation.

The Playwright suite uses an isolated `_test` database and a development Next.js server with the local media adapter. It covers secure UI login; UI draft saving and publishing; publication of images, section visibility and ordering; category/product creation; multiple product photographs; enquiry context; pricing display; unpublished direct URL denial; visitor enquiry persistence; private notes and status updates; global phone/footer/SEO propagation; invalid uploads and referenced-media deletion protection; unauthenticated API access; editor restrictions; CSRF; logout; mobile menu keyboard dismissal; gallery keyboard/lightbox; and page overflow at 375, 390, 768, 1024, 1366, 1440 and 1920 pixels.

Verified on 28 November 2026:

| Check                                          | Result                                                                  |
| ---------------------------------------------- | ----------------------------------------------------------------------- |
| Prisma schema generation and initial migration | Passed against local PostgreSQL 18                                      |
| Repeatable development seed                    | Passed; existing CMS changes preserved                                  |
| TypeScript                                     | Passed                                                                  |
| ESLint with zero warnings                      | Passed                                                                  |
| Unit tests                                     | 15 passed, including production storage and unsafe URL boundaries       |
| Next.js optimized production build             | Passed                                                                  |
| Playwright workflows                           | 4 passed against isolated PostgreSQL `_test` database                   |
| Required public widths                         | 375, 390, 768, 1024, 1366, 1440, 1920px checked; no horizontal overflow |
| Dependency audit                               | Zero known vulnerabilities at verification time                         |
| Visual review                                  | Desktop and mobile homepage plus admin screenshots reviewed             |

The fourth browser scenario additionally creates a category and a published product with two images through the admin UI, and visits every administration screen. The suite verifies draft privacy in the sitemap. It identified and helped fix a navigation loading race and ambiguous field labels.

Cloudinary account integration, Neon production connectivity, real production DNS/HTTPS, and final client assets require owner-supplied configuration and a post-configuration smoke test. Cloudinary signing, provider-failure handling and rejection of production local storage have automated unit coverage. Live Cloudinary persistence cannot be verified without the owner's credentials. No production deployment has been performed.
