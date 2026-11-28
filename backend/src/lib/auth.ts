import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { db } from './db';
import { allowedOrigins } from './env';
export const cookieName = 'ctc_session';
export const hashToken = (s: string) => createHash('sha256').update(s).digest('hex');
export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export function tokenFromRequest(req: Request) {
  const raw = req.headers.get('cookie') || '';
  return raw
    .split(';')
    .map((c) => c.trim())
    .find((c) => c.startsWith(cookieName + '='))
    ?.slice(cookieName.length + 1);
}
export function assertTrustedProxy(req: Request) {
  const expected = process.env.API_PROXY_SECRET || '';
  const supplied = req.headers.get('x-ctc-proxy-key') || '';
  if (
    expected.length < 32 ||
    !timingSafeEqual(
      createHash('sha256').update(expected).digest(),
      createHash('sha256').update(supplied).digest(),
    )
  )
    throw new HttpError(403, 'Trusted API proxy required');
}
export async function currentUser(req: Request) {
  const token = tokenFromRequest(req);
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const session = await db.session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: true },
  });
  return session && session.expiresAt > new Date() && session.user.active ? session.user : null;
}
export async function requireUser(req: Request, adminOnly = false) {
  const u = await currentUser(req);
  if (!u) throw new HttpError(401, 'Sign in to continue');
  if (adminOnly && u.role !== 'ADMIN')
    throw new HttpError(403, 'Administrator permission required');
  return u;
}
export function sessionCookie(token: string, expires: Date) {
  return `${cookieName}=${token}; Path=/; HttpOnly; SameSite=Lax; Expires=${expires.toUTCString()}${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`;
}
export async function createSession(userId: string) {
  const token = randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 8 * 60 * 60 * 1000);
  await db.session.create({ data: { tokenHash: hashToken(token), userId, expiresAt } });
  return sessionCookie(token, expiresAt);
}
export function checkOrigin(req: Request) {
  const origin = req.headers.get('origin');
  if (!origin || !allowedOrigins().includes(origin))
    throw new HttpError(403, 'Unrecognized request origin');
}
export async function rateLimit(key: string, limit: number, windowSeconds: number) {
  const now = new Date();
  const result = await db.$queryRaw<
    Array<{ count: number }>
  >`INSERT INTO "RateLimit" ("key","count","expiresAt") VALUES (${key},1,${new Date(now.getTime() + windowSeconds * 1000)}) ON CONFLICT ("key") DO UPDATE SET "count" = CASE WHEN "RateLimit"."expiresAt" < ${now} THEN 1 ELSE "RateLimit"."count" + 1 END, "expiresAt" = CASE WHEN "RateLimit"."expiresAt" < ${now} THEN ${new Date(now.getTime() + windowSeconds * 1000)} ELSE "RateLimit"."expiresAt" END RETURNING "count"`;
  if (result[0].count > limit)
    throw new HttpError(429, 'Too many attempts. Please try again later.');
}
export async function clientKey(req: Request) {
  return hashToken(req.headers.get('x-ctc-client-ip') || 'unknown');
}
export async function audit(actorId: string, action: string, entity: string, entityId: string) {
  await db.auditLog.create({ data: { actorId, action, entity, entityId } });
}
