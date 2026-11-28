import { z } from 'zod';
import { db } from '../lib/db';
import { requireUser, HttpError } from '../lib/auth';
import { pageContentSchema, settingsSchema } from '../../../src/lib/validation';
const include = { category: true, images: { orderBy: { sortOrder: 'asc' as const } } };
const published = { status: 'PUBLISHED' as const, category: { visible: true } };
const querySchema = z.object({
  q: z.string().max(120).default(''),
  slug: z.string().max(120).default(''),
  category: z.string().max(120).default(''),
  categoryId: z.string().max(120).default(''),
  excludeId: z.string().max(120).default(''),
  ids: z.string().max(10000).default(''),
  featured: z.enum(['true', 'false']).optional(),
  sort: z.enum(['name', 'latest']).default('latest'),
  take: z.coerce.number().int().min(1).max(100).default(12),
  skip: z.coerce.number().int().min(0).max(1000000).default(0),
});
export async function readContent(req: Request, resource: string) {
  const q = querySchema.parse(Object.fromEntries(new URL(req.url).searchParams));
  const ids = q.ids ? q.ids.split(',').slice(0, 100) : [];
  let result: unknown;
  switch (resource) {
    case 'settings': {
      const s = await db.siteSettings.findUnique({ where: { id: 'global' } });
      if (!s) throw new HttpError(503, 'Website content has not been initialized');
      result = settingsSchema.parse(s.data);
      break;
    }
    case 'page':
    case 'preview': {
      if (resource === 'preview') await requireUser(req);
      const p = await db.page.findUnique({ where: { slug: q.slug } });
      result =
        !p || (resource !== 'preview' && (p.status !== 'PUBLISHED' || !p.published))
          ? null
          : {
              id: p.id,
              slug: p.slug,
              title: p.title,
              status: p.status,
              updatedAt: p.updatedAt,
              content: pageContentSchema.parse(resource === 'preview' ? p.draft : p.published),
            };
      break;
    }
    case 'categories':
      result = await db.category.findMany({
        where: { visible: true, ...(ids.length ? { id: { in: ids } } : {}) },
        orderBy: { sortOrder: 'asc' },
      });
      break;
    case 'category':
      result = await db.category.findFirst({ where: { slug: q.slug, visible: true } });
      break;
    case 'products': {
      const where = {
        ...published,
        ...(q.category ? { category: { visible: true, slug: q.category } } : {}),
        ...(q.categoryId ? { categoryId: q.categoryId } : {}),
        ...(q.excludeId ? { id: { not: q.excludeId } } : {}),
        ...(ids.length ? { id: { in: ids } } : {}),
        ...(q.featured === 'true' ? { featured: true } : {}),
        ...(q.q
          ? {
              OR: [
                { name: { contains: q.q, mode: 'insensitive' as const } },
                { sku: { contains: q.q, mode: 'insensitive' as const } },
                { description: { contains: q.q, mode: 'insensitive' as const } },
              ],
            }
          : {}),
      };
      const [rows, total] = await Promise.all([
        db.product.findMany({
          where,
          include,
          orderBy: q.sort === 'name' ? { name: 'asc' } : { updatedAt: 'desc' },
          take: q.take,
          skip: q.skip,
        }),
        db.product.count({ where }),
      ]);
      result = {
        products: rows.map((p) => ({ ...p, price: p.priceMode === 'SHOW' ? p.price : null })),
        total,
      };
      break;
    }
    case 'product': {
      const p = await db.product.findFirst({ where: { ...published, slug: q.slug }, include });
      result = p ? { ...p, price: p.priceMode === 'SHOW' ? p.price : null } : null;
      break;
    }
    case 'gallery':
      result = await db.galleryItem.findMany({
        where: {
          visible: true,
          ...(ids.length ? { id: { in: ids } } : {}),
          ...(q.featured === 'true' ? { featured: true } : {}),
        },
        orderBy: { sortOrder: 'asc' },
        take: q.take,
        skip: q.skip,
      });
      break;
    case 'sitemap': {
      const [pages, products, categories] = await Promise.all([
        db.page.findMany({
          where: { status: 'PUBLISHED' },
          select: { slug: true, published: true, updatedAt: true },
        }),
        db.product.findMany({ where: published, select: { slug: true, updatedAt: true } }),
        db.category.findMany({ where: { visible: true }, select: { slug: true, updatedAt: true } }),
      ]);
      result = [
        ...pages
          .filter((p) => p.published !== null)
          .map((p) => ({ path: p.slug === 'home' ? '' : '/' + p.slug, updatedAt: p.updatedAt })),
        ...products.map((p) => ({ path: '/products/' + p.slug, updatedAt: p.updatedAt })),
        ...categories.map((c) => ({ path: '/categories/' + c.slug, updatedAt: c.updatedAt })),
      ];
      break;
    }
    default:
      throw new HttpError(404, 'Unknown public resource');
  }
  return Response.json(result, { headers: { 'Cache-Control': 'no-store' } });
}
