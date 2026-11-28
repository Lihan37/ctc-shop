import { db } from '../lib/db';
import { checkOrigin, tokenFromRequest, hashToken, sessionCookie } from '../lib/auth';
import { errorResponse } from '../lib/http';
export async function POST(req: Request) {
  try {
    checkOrigin(req);
    const token = tokenFromRequest(req);
    if (token) await db.session.deleteMany({ where: { tokenHash: hashToken(token) } });
    return Response.json(
      { ok: true },
      { headers: { 'Set-Cookie': sessionCookie('', new Date(0)) } },
    );
  } catch (e) {
    return errorResponse(e);
  }
}
