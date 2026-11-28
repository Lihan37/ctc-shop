import { siteUrl, sitemapEntries } from '@/lib/content';
export const dynamic = 'force-dynamic';
export default async function sitemap() {
  return (await sitemapEntries()).map((entry) => ({
    url: siteUrl() + entry.path,
    lastModified: entry.updatedAt,
  }));
}
