import { z } from 'zod';
import { hash } from 'bcryptjs';
import sharp from 'sharp';
import { db } from '../lib/db';
import { audit, checkOrigin, requireUser, HttpError } from '../lib/auth';
import { errorResponse } from '../lib/http';
import {
  categorySchema,
  productSchema,
  pageSchema,
  settingsSchema,
  gallerySchema,
  userSchema,
} from '../../../src/lib/validation';
import { storeImage, deleteImage } from '../lib/storage';
type Context = { params: Promise<{ resource: string }> };
const adminOnly = ['settings', 'users', 'audit'];
const userSelect = { id: true, email: true, name: true, role: true, active: true, createdAt: true };
export async function GET(req: Request, ctx: Context) {
  try {
    const { resource } = await ctx.params;
    await requireUser(req, adminOnly.includes(resource));
    const url = new URL(req.url);
    const q = url.searchParams.get('q')?.slice(0, 200) || '';
    const page = Math.max(1, Number(url.searchParams.get('page')) || 1);
    const take = 30,
      skip = (page - 1) * take;
    let result: unknown;
    switch (resource) {
      case 'overview': {
        const [products, published, categories, pending, recent, updates] = await Promise.all([
          db.product.count(),
          db.product.count({ where: { status: 'PUBLISHED' } }),
          db.category.count(),
          db.enquiry.count({ where: { status: 'NEW' } }),
          db.enquiry.findMany({ take: 5, orderBy: { createdAt: 'desc' } }),
          db.page.findMany({
            take: 5,
            orderBy: { updatedAt: 'desc' },
            select: { title: true, updatedAt: true, status: true },
          }),
        ]);
        result = { products, published, categories, pending, recent, updates };
        break;
      }
      case 'pages':
        result = await db.page.findMany({ orderBy: { slug: 'asc' } });
        break;
      case 'products':
        result = await db.product.findMany({
          include: { images: { orderBy: { sortOrder: 'asc' } }, category: true },
          where: { name: { contains: q, mode: 'insensitive' } },
          orderBy: { updatedAt: 'desc' },
          take,
          skip,
        });
        break;
      case 'categories':
        result = await db.category.findMany({ orderBy: { sortOrder: 'asc' } });
        break;
      case 'gallery':
        result = await db.galleryItem.findMany({ orderBy: { sortOrder: 'asc' } });
        break;
      case 'media':
        result = await db.mediaAsset.findMany({
          where: {
            OR: [
              { alt: { contains: q, mode: 'insensitive' } },
              { tags: { contains: q, mode: 'insensitive' } },
            ],
          },
          orderBy: { createdAt: 'desc' },
          take,
          skip,
        });
        break;
      case 'enquiries': {
        const id = url.searchParams.get('id');
        if (id) {
          result = await db.enquiry.findUnique({
            where: { id },
            include: {
              notes: {
                include: { author: { select: { name: true } } },
                orderBy: { createdAt: 'desc' },
              },
            },
          });
          break;
        }
        const s = url.searchParams.get('status');
        const where = {
          ...(s && ['NEW', 'CONTACTED', 'FOLLOW_UP', 'CLOSED'].includes(s)
            ? { status: s as 'NEW' }
            : {}),
          OR: [
            { name: { contains: q, mode: 'insensitive' as const } },
            { company: { contains: q, mode: 'insensitive' as const } },
            { interest: { contains: q, mode: 'insensitive' as const } },
          ],
        };
        if (url.searchParams.get('export') === 'csv') {
          const rows = await db.enquiry.findMany({
            where,
            take: 10000,
            orderBy: { createdAt: 'desc' },
          });
          const cell = (s: unknown) =>
            '"' +
            String(s ?? '')
              .replace(/^[=+@\-\t\r]/, "'$&")
              .replaceAll('"', '""') +
            '"';
          return new Response(
            [
              [
                'Name',
                'Company',
                'Phone',
                'Email',
                'Interest',
                'Quantity',
                'Message',
                'Status',
                'Submitted',
              ],
              ...rows.map((r) => [
                r.name,
                r.company,
                r.phone,
                r.email,
                r.interest,
                r.quantity,
                r.message,
                r.status,
                r.createdAt.toISOString(),
              ]),
            ]
              .map((r) => r.map(cell).join(','))
              .join('\r\n'),
            {
              headers: {
                'Content-Type': 'text/csv',
                'Content-Disposition': 'attachment; filename="ctc-enquiries.csv"',
                'Cache-Control': 'no-store',
              },
            },
          );
        }
        result = {
          rows: await db.enquiry.findMany({ where, orderBy: { createdAt: 'desc' }, take, skip }),
          total: await db.enquiry.count({ where }),
        };
        break;
      }
      case 'settings':
        result = (await db.siteSettings.findUnique({ where: { id: 'global' } }))?.data;
        break;
      case 'users':
        result = await db.adminUser.findMany({ select: userSelect });
        break;
      case 'audit':
        result = await db.auditLog.findMany({ take, skip, orderBy: { createdAt: 'desc' } });
        break;
      default:
        throw new HttpError(404, 'Unknown resource');
    }
    return Response.json(result, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (e) {
    return errorResponse(e);
  }
}
export async function POST(req: Request, ctx: Context) {
  return mutate(req, ctx);
}
export async function PATCH(req: Request, ctx: Context) {
  return mutate(req, ctx);
}
export async function DELETE(req: Request, ctx: Context) {
  return mutate(req, ctx);
}
async function mutate(req: Request, ctx: Context) {
  try {
    checkOrigin(req);
    const { resource } = await ctx.params;
    const user = await requireUser(req, adminOnly.includes(resource));
    let result: unknown;
    let entityId = 'global';
    const deleting = req.method === 'DELETE';
    let action = deleting ? 'DELETE' : 'SAVE';
    if (resource === 'media' && req.headers.get('content-type')?.includes('multipart/form-data')) {
      if (Number(req.headers.get('content-length') || 0) > 4.4 * 1024 * 1024)
        throw new HttpError(413, 'Image must be smaller than 4 MB');
      const form = await req.formData();
      const file = form.get('file');
      if (
        !(file instanceof File) ||
        file.size > 4 * 1024 * 1024 ||
        !['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(file.type)
      )
        throw new HttpError(400, 'Upload a JPEG, PNG, WebP or AVIF image under 4 MB');
      const alt = z.string().min(1).max(250).parse(form.get('alt'));
      const raw = Buffer.from(await file.arrayBuffer());
      let meta;
      try {
        meta = await sharp(raw, { limitInputPixels: 40000000 }).metadata();
      } catch {
        throw new HttpError(400, 'Invalid image content');
      }
      const expected: Record<string, string> = {
        'image/jpeg': 'jpeg',
        'image/png': 'png',
        'image/webp': 'webp',
        'image/avif': 'heif',
      };
      if (meta.format !== expected[file.type])
        throw new HttpError(400, 'File content does not match its image type');
      const buffer = await sharp(raw, { limitInputPixels: 40000000 })
        .rotate()
        .resize({ width: 2400, height: 2400, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 85 })
        .toBuffer();
      const output = await sharp(buffer).metadata();
      const stored = await storeImage(buffer);
      result = await db.mediaAsset.create({
        data: {
          ...stored,
          alt,
          tags: String(form.get('tags') || '').slice(0, 250),
          mime: 'image/webp',
          bytes: buffer.length,
          width: output.width!,
          height: output.height!,
        },
      });
      entityId = (result as { id: string }).id;
    } else {
      const raw = await req.json();
      const id = raw.id ? z.string().min(1).max(100).parse(raw.id) : undefined;
      entityId = id || 'new';
      switch (resource) {
        case 'pages': {
          action = raw.publish ? 'PUBLISH' : raw.archive ? 'ARCHIVE' : 'SAVE_DRAFT';
          if (deleting) throw new HttpError(400, 'Archive a page instead of deleting it');
          const data = pageSchema.parse(raw);
          if (id) {
            const prior = await db.page.findUniqueOrThrow({ where: { id } });
            if (
              ['home', 'about', 'products', 'gallery', 'contact'].includes(prior.slug) &&
              data.slug !== prior.slug
            )
              throw new HttpError(400, 'Core page slugs cannot be changed');
          }
          result = await db.page.upsert({
            where: { id: id || '__new__' },
            create: {
              ...data,
              published: raw.publish ? data.draft : undefined,
              status: raw.publish ? 'PUBLISHED' : 'DRAFT',
            },
            update: {
              title: data.title,
              slug: data.slug,
              draft: data.draft,
              ...(raw.publish
                ? { published: data.draft, status: 'PUBLISHED' as const }
                : raw.archive
                  ? { status: 'ARCHIVED' as const }
                  : {}),
            },
          });
          break;
        }
        case 'categories': {
          if (deleting) {
            if (!id) throw new HttpError(400, 'Missing category ID');
            if (await db.product.count({ where: { categoryId: id } }))
              throw new HttpError(
                409,
                'Move or archive category products before deleting this category',
              );
            result = await db.category.delete({ where: { id } });
          } else {
            const data = categorySchema.parse(raw);
            result = await db.category.upsert({
              where: { id: id || '__new__' },
              create: data,
              update: data,
            });
          }
          break;
        }
        case 'products': {
          if (deleting) {
            if (!id) throw new HttpError(400, 'Missing product ID');
            result = await db.product.update({ where: { id }, data: { status: 'ARCHIVED' } });
          } else {
            const { images, ...data } = productSchema.parse(raw);
            result = await db.$transaction(async (tx) => {
              const p = await tx.product.upsert({
                where: { id: id || '__new__' },
                create: data,
                update: data,
              });
              await tx.productImage.deleteMany({ where: { productId: p.id } });
              await tx.productImage.createMany({
                data: images.map((im, i) => ({ ...im, sortOrder: i, productId: p.id })),
              });
              return p;
            });
          }
          break;
        }
        case 'gallery': {
          if (deleting) {
            if (!id) throw new HttpError(400, 'Missing gallery ID');
            result = await db.galleryItem.delete({ where: { id } });
          } else {
            const data = gallerySchema.parse(raw);
            result = await db.galleryItem.upsert({
              where: { id: id || '__new__' },
              create: data,
              update: data,
            });
          }
          break;
        }
        case 'settings': {
          if (deleting) throw new HttpError(400, 'Cannot delete global settings');
          const data = settingsSchema.parse(raw);
          result = await db.siteSettings.upsert({
            where: { id: 'global' },
            create: { id: 'global', data },
            update: { data },
          });
          break;
        }
        case 'enquiries': {
          if (deleting) throw new HttpError(400, 'Enquiries cannot be deleted from the inbox');
          if (!id) throw new HttpError(400, 'Missing enquiry ID');
          const data = z
            .object({
              status: z.enum(['NEW', 'CONTACTED', 'FOLLOW_UP', 'CLOSED']),
              read: z.boolean(),
              note: z.string().max(4000).default(''),
            })
            .parse(raw);
          result = await db.$transaction(async (tx) => {
            const r = await tx.enquiry.update({
              where: { id },
              data: { status: data.status, read: data.read },
            });
            if (data.note.trim())
              await tx.enquiryNote.create({
                data: { enquiryId: id, authorId: user.id, body: data.note.trim() },
              });
            return r;
          });
          break;
        }
        case 'users': {
          if (deleting) throw new HttpError(400, 'Deactivate accounts instead of deleting');
          const { password, ...data } = userSchema.parse(raw);
          if (id === user.id && (!data.active || data.role !== 'ADMIN'))
            throw new HttpError(400, 'You cannot remove your own administrator access');
          if (password && (password.length < 14 || Buffer.byteLength(password) > 72))
            throw new HttpError(
              400,
              'Passwords require at least 14 characters and at most 72 UTF-8 bytes',
            );
          if (!id && !password) throw new HttpError(400, 'Password is required for new users');
          result = await db.$transaction(async (tx) => {
            const u = await tx.adminUser.upsert({
              where: { id: id || '__new__' },
              create: { ...data, passwordHash: await hash(password || '', 12) },
              update: { ...data, ...(password ? { passwordHash: await hash(password, 12) } : {}) },
              select: userSelect,
            });
            if (id) await tx.session.deleteMany({ where: { userId: id } });
            return u;
          });
          break;
        }
        case 'media': {
          if (!id) throw new HttpError(400, 'Missing media ID');
          const asset = await db.mediaAsset.findUniqueOrThrow({ where: { id } });
          if (deleting) {
            const [pages, settings, categories, products, gallery] = await Promise.all([
              db.page.findMany({ select: { draft: true, published: true } }),
              db.siteSettings.findMany({ select: { data: true } }),
              db.category.count({ where: { image: asset.url } }),
              db.productImage.count({ where: { url: asset.url } }),
              db.galleryItem.count({ where: { url: asset.url } }),
            ]);
            if (
              categories ||
              products ||
              gallery ||
              JSON.stringify([pages, settings]).includes(asset.url)
            )
              throw new HttpError(
                409,
                'This image is referenced. Replace it in all content and drafts before deleting.',
              );
            await deleteImage(asset);
            result = await db.mediaAsset.delete({ where: { id } });
          } else
            result = await db.mediaAsset.update({
              where: { id },
              data: z
                .object({ alt: z.string().min(1).max(250), tags: z.string().max(250) })
                .parse(raw),
            });
          break;
        }
        default:
          throw new HttpError(404, 'Unknown resource');
      }
      if (result && typeof result === 'object' && 'id' in result) entityId = String(result.id);
    }
    await audit(user.id, action, resource, entityId);
    return Response.json(result);
  } catch (e) {
    return errorResponse(e);
  }
}
