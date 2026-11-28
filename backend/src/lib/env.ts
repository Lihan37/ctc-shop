import { z } from 'zod';
const origin = z
  .string()
  .url()
  .refine((s) => new URL(s).origin === s, 'Use an exact origin without a path or trailing slash');
export function validateBackendEnv(values: NodeJS.ProcessEnv = process.env) {
  const parsed = z
    .object({
      DATABASE_URL: z.string().min(1),
      FRONTEND_URL: origin,
      CORS_ORIGIN: z.string().min(1),
      API_PROXY_SECRET: z.string().min(32),
      STORAGE_PROVIDER: z.enum(['local', 'cloudinary', 's3']).default('local'),
      PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    })
    .parse(values);
  const origins = parsed.CORS_ORIGIN.split(',').map((s) => origin.parse(s.trim()));
  if (!origins.includes(parsed.FRONTEND_URL))
    throw new Error('CORS_ORIGIN must include FRONTEND_URL');
  if (values.NODE_ENV === 'production') {
    if (
      origins.some(
        (s) =>
          !s.startsWith('https://') || ['localhost', '127.0.0.1'].includes(new URL(s).hostname),
      )
    )
      throw new Error('Production frontend origins must use public HTTPS');
    if (parsed.STORAGE_PROVIDER !== 'cloudinary')
      throw new Error('This Railway deployment requires Cloudinary persistent media');
    z.object({
      CLOUDINARY_CLOUD_NAME: z.string().min(1),
      CLOUDINARY_API_KEY: z.string().min(1),
      CLOUDINARY_API_SECRET: z.string().min(1),
    }).parse(values);
  }
  return { ...parsed, origins };
}
export function allowedOrigins() {
  return (process.env.CORS_ORIGIN || process.env.FRONTEND_URL || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}
