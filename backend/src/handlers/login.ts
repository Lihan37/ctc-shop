import { compare, hash } from 'bcryptjs';
import { z } from 'zod';
import { db } from '../lib/db';
import { checkOrigin, createSession, clientKey, rateLimit, audit, HttpError } from '../lib/auth';
import { errorResponse } from '../lib/http';
export async function POST(req: Request) {
  try {
    checkOrigin(req);
    await rateLimit('login-ip:' + (await clientKey(req)), 10, 900);
    const { email, password } = z
      .object({ email: z.email().max(254), password: z.string().min(1).max(128) })
      .parse(await req.json());
    await rateLimit('login-user:' + email.toLowerCase(), 10, 900);
    const user = await db.adminUser.findUnique({ where: { email: email.toLowerCase() } });
    const valid = await compare(
      password,
      user?.passwordHash || (await hash('unavailable-account', 12)),
    );
    if (!user || !user.active || !valid) throw new HttpError(401, 'Invalid email or password');
    const sessionCookie = await createSession(user.id);
    await audit(user.id, 'LOGIN', 'user', user.id);
    return Response.json({ ok: true }, { headers: { 'Set-Cookie': sessionCookie } });
  } catch (e) {
    return errorResponse(e);
  }
}
