import { backendRead } from './backend';
import { pageContentSchema, settingsSchema } from './validation';
import type { CategoryRecord, ProductRecord, GalleryRecord, PageRecord } from './api-types';
export async function settings() {
  return settingsSchema.parse(await backendRead('settings'));
}
export async function page(slug: string, preview = false) {
  const record = await backendRead<PageRecord | null>(
    preview ? 'preview' : 'page',
    { slug },
    preview,
  );
  return record ? { ...record, content: pageContentSchema.parse(record.content) } : null;
}
export function categories(ids?: string[]) {
  return backendRead<CategoryRecord[]>('categories', { ids: ids?.join(',') });
}
export function categoryBySlug(slug: string) {
  return backendRead<CategoryRecord | null>('category', { slug });
}
export function productBySlug(slug: string) {
  return backendRead<ProductRecord | null>('product', { slug });
}
export function catalogProducts(
  options: {
    q?: string;
    category?: string;
    categoryId?: string;
    excludeId?: string;
    ids?: string[];
    featured?: boolean;
    sort?: 'name' | 'latest';
    take?: number;
    skip?: number;
  } = {},
) {
  return backendRead<{ products: ProductRecord[]; total: number }>('products', {
    ...options,
    ids: options.ids?.join(','),
  });
}
export function galleryItems(
  options: { ids?: string[]; featured?: boolean; take?: number; skip?: number } = {},
) {
  return backendRead<GalleryRecord[]>('gallery', { ...options, ids: options.ids?.join(',') });
}
export function sitemapEntries() {
  return backendRead<{ path: string; updatedAt: string }[]>('sitemap');
}
export function siteUrl() {
  if (process.env.SITE_URL) return process.env.SITE_URL;
  if (process.env.NODE_ENV === 'production') throw new Error('SITE_URL is required');
  return 'http://127.0.0.1:3000';
}
