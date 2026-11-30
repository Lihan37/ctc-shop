import { z } from 'zod';
export const clean = (s: string) =>
  s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim();
const text = (max = 500) => z.string().max(max).transform(clean);
export const safeUrl = z
  .string()
  .max(2048)
  .refine((s) => {
    if (!s) return true;
    if (/[\u0000-\u0020\\]/.test(s)) return false;
    if (/^\/(?!\/)/.test(s)) return true;
    try {
      const url = new URL(s);
      return url.protocol === 'https:' && !!url.hostname && !url.username && !url.password;
    } catch {
      return false;
    }
  }, 'Use a relative path or HTTPS URL');
export function normalizePhone(value: string) {
  const n = value.replace(/[\s()+-]/g, '');
  if (/^01[3-9]\d{8}$/.test(n)) return '+88' + n;
  if (/^8801[3-9]\d{8}$/.test(n)) return '+' + n;
  return null;
}
export function whatsappUrl(
  value: string,
  message = 'Hello CTC, I would like to discuss a wholesale enquiry.',
) {
  const p = normalizePhone(value);
  return p ? `https://wa.me/${p.slice(1)}?text=${encodeURIComponent(message)}` : null;
}
export const enquirySchema = z.object({
  name: text(120).pipe(z.string().min(2)),
  company: text(160).pipe(z.string().min(2)),
  phone: text(40).refine((s) => !!normalizePhone(s), 'Enter a valid Bangladesh mobile number'),
  email: z.union([z.literal(''), z.email().max(254)]).default(''),
  interest: text(200).pipe(z.string().min(2)),
  quantity: text(80).default(''),
  message: text(4000).pipe(z.string().min(10)),
  website: z.literal('').default(''),
});
export const sectionTypes = [
  'hero',
  'textImage',
  'banner',
  'products',
  'categories',
  'gallery',
  'features',
  'cta',
  'faq',
  'richText',
  'contact',
  'team',
] as const;
export const sectionSchema = z.object({
  id: z.string().max(80),
  type: z.enum(sectionTypes),
  visible: z.boolean().default(true),
  eyebrow: text(120).default(''),
  title: text(250).default(''),
  body: text(6000).default(''),
  image: safeUrl.default(''),
  mobileImage: safeUrl.default(''),
  imageAlt: text(250).default(''),
  caption: text(500).default(''),
  emptyTitle: text(250).default('A collection shaped around your needs.'),
  emptyBody: text(2000).default(
    'Our online product catalogue is being prepared. Discuss current products and wholesale availability with our team.',
  ),
  emptyButton: text(100).default('Enquire about the current range'),
  emptyHref: safeUrl.default('/contact'),
  imagePosition: z.enum(['center', 'left', 'right']).default('center'),
  alignment: z.enum(['left', 'center', 'right']).default('left'),
  overlay: z.number().min(0).max(0.85).default(0.25),
  button: text(100).default(''),
  href: safeUrl.default(''),
  secondaryButton: text(100).default(''),
  secondaryHref: safeUrl.default(''),
  items: z
    .array(
      z.object({
        title: text(200),
        body: text(2000),
        icon: z.enum(['package', 'layers', 'message', 'globe']).default('package'),
      }),
    )
    .max(20)
    .default([]),
  selectedIds: z.array(z.string()).max(100).default([]),
  teamGroups: z
    .array(
      z.object({
        title: text(160),
        kind: z.enum(['leadership', 'department', 'shop']).default('department'),
        members: z
          .array(
            z.object({
              name: text(160).pipe(z.string().min(1)),
              role: text(200),
              level: z.number().int().min(0).max(2).default(0),
            }),
          )
          .max(30),
      }),
    )
    .max(15)
    .default([]),
});
export type Section = z.infer<typeof sectionSchema>;
export const pageContentSchema = z.object({
  heroTitle: text(250).default(''),
  subtitle: text(1000).default(''),
  bannerImage: safeUrl.default(''),
  seoTitle: text(160).default(''),
  seoDescription: text(320).default(''),
  socialImage: safeUrl.default(''),
  template: z
    .object({
      emptyTitle: text(250).default('Our online collection is taking shape.'),
      emptyBody: text(2000).default(
        'Contact our team to discuss the current range and your wholesale requirements.',
      ),
      emptyButton: text(100).default('Enquire about the collection'),
      contactTitle: text(250).default('From your first enquiry\nto your next collection.'),
      formTitle: text(250).default('Tell us what you have in mind.'),
    })
    .prefault({}),
  sections: z.array(sectionSchema).max(40),
});
export type PageContent = z.infer<typeof pageContentSchema>;
export const pageSchema = z.object({
  slug: z
    .string()
    .regex(/^(home|[a-z0-9]+(?:-[a-z0-9]+)*)$/)
    .max(100),
  title: text(160).pipe(z.string().min(1)),
  draft: pageContentSchema,
  status: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']).default('DRAFT'),
});
export const categorySchema = z.object({
  name: text(120).pipe(z.string().min(1)),
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description: text(2000),
  image: safeUrl,
  visible: z.boolean(),
  featured: z.boolean(),
  sortOrder: z.number().int().min(0),
  seoTitle: text(160).default(''),
  seoDescription: text(320).default(''),
});
export const productSchema = z
  .object({
    name: text(180).pipe(z.string().min(1)),
    slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    sku: text(100),
    description: text(6000),
    categoryId: z.string().min(1),
    status: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']),
    featured: z.boolean(),
    priceMode: z.enum(['HIDDEN', 'ENQUIRY', 'SHOW']),
    price: z.number().nonnegative().nullable(),
    specifications: z.record(z.string().max(80), text(500)),
    seoTitle: text(160),
    seoDescription: text(320),
    images: z
      .array(
        z.object({ url: safeUrl.pipe(z.string().min(1)), alt: text(250).pipe(z.string().min(1)) }),
      )
      .max(20),
  })
  .refine((p) => p.priceMode !== 'SHOW' || p.price !== null, {
    message: 'Enter a price before making it visible',
    path: ['price'],
  });
export const settingsSchema = z.object({
  company: text(160),
  description: text(2000),
  phone: text(40),
  whatsapp: text(40),
  address: text(1000),
  facebook: safeUrl,
  mapUrl: safeUrl,
  logo: safeUrl,
  favicon: safeUrl,
  footerDescription: text(2000),
  developerCredit: text(160).default('Developed by Eanur Rahman'),
  openingHours: text(300),
  announcement: z.object({
    enabled: z.boolean(),
    text: text(300),
    href: safeUrl,
    style: z.enum(['dark', 'gold']),
  }),
  navigation: z.array(z.object({ label: text(80), href: safeUrl })).max(20),
  footerLinks: z.array(z.object({ label: text(80), href: safeUrl })).max(20),
});
export type Settings = z.infer<typeof settingsSchema>;
export const gallerySchema = z.object({
  url: safeUrl.pipe(z.string().min(1)),
  alt: text(250).pipe(z.string().min(1)),
  caption: text(500),
  category: text(120),
  visible: z.boolean(),
  featured: z.boolean(),
  sortOrder: z.number().int().min(0),
});
export const userSchema = z.object({
  name: text(120).pipe(z.string().min(1)),
  email: z
    .email()
    .max(254)
    .transform((s) => s.toLowerCase()),
  role: z.enum(['ADMIN', 'EDITOR']),
  active: z.boolean(),
  password: z.string().max(128).optional(),
});
