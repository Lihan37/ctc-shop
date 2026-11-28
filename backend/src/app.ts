import { randomUUID } from 'node:crypto';
import { db } from './lib/db';
import { assertTrustedProxy, currentUser, HttpError } from './lib/auth';
import { allowedOrigins } from './lib/env';
import { errorResponse } from './lib/http';
import * as admin from './handlers/admin';
import { POST as login } from './handlers/login';
import { POST as logout } from './handlers/logout';
import { POST as enquiry } from './handlers/enquiries';
import { readContent } from './handlers/public';
export async function handleRequest(req: Request): Promise<Response> {
  const start = Date.now(),
    requestId = randomUUID(),
    path = new URL(req.url).pathname;
  const origin = req.headers.get('origin');
  let response: Response;
  try {
    if (origin && !allowedOrigins().includes(origin))
      throw new HttpError(403, 'Unrecognized request origin');
    if (req.method === 'OPTIONS') {
      if (!origin) throw new HttpError(403, 'Origin required');
      response = new Response(null, { status: 204 });
    } else if (path === '/health' && req.method === 'GET') {
      await db.$queryRaw`SELECT 1`;
      response = Response.json({ status: 'ok', service: 'ctc-api' });
    } else {
      assertTrustedProxy(req);
      if (path === '/api/auth/login' && req.method === 'POST') response = await login(req);
      else if (path === '/api/auth/logout' && req.method === 'POST') response = await logout(req);
      else if (path === '/api/auth/me' && req.method === 'GET') {
        const u = await currentUser(req);
        response = Response.json(
          u ? { id: u.id, name: u.name, email: u.email, role: u.role } : null,
        );
      } else if (path === '/api/enquiries' && req.method === 'POST') response = await enquiry(req);
      else if (/^\/api\/admin\/[a-z]+$/.test(path)) {
        const ctx = { params: Promise.resolve({ resource: path.split('/').at(-1)! }) };
        switch (req.method) {
          case 'GET':
            response = await admin.GET(req, ctx);
            break;
          case 'POST':
            response = await admin.POST(req, ctx);
            break;
          case 'PATCH':
            response = await admin.PATCH(req, ctx);
            break;
          case 'DELETE':
            response = await admin.DELETE(req, ctx);
            break;
          default:
            throw new HttpError(405, 'Method not allowed');
        }
      } else if (/^\/api\/public\/[a-z]+$/.test(path) && req.method === 'GET')
        response = await readContent(req, path.split('/').at(-1)!);
      else throw new HttpError(404, 'Route not found');
    }
  } catch (e) {
    response =
      path === '/health'
        ? Response.json({ status: 'unavailable' }, { status: 503 })
        : errorResponse(e);
  }
  response.headers.set('Cache-Control', 'no-store');
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('X-Request-Id', requestId);
  response.headers.set('Referrer-Policy', 'no-referrer');
  if (origin && allowedOrigins().includes(origin)) {
    response.headers.set('Access-Control-Allow-Origin', origin);
    response.headers.set('Access-Control-Allow-Credentials', 'true');
    response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
    response.headers.set('Access-Control-Allow-Headers', 'Content-Type, X-CSRF-Token');
    response.headers.set('Vary', 'Origin');
  }
  console.log(
    JSON.stringify({
      requestId,
      method: req.method,
      path,
      status: response.status,
      durationMs: Date.now() - start,
    }),
  );
  return response;
}
