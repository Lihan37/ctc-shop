import { backendFetch } from '@/lib/backend';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;
type Context = { params: Promise<{ path: string[] }> };
async function proxy(req: Request, ctx: Context) {
  const { path } = await ctx.params;
  const route = path.join('/');
  if (!/^(auth\/(login|logout|me)|enquiries|admin\/[a-z]+|public\/[a-z]+)$/.test(route))
    return Response.json({ error: 'Route not found' }, { status: 404 });
  const expected = process.env.SITE_URL
    ? new URL(process.env.SITE_URL).origin
    : new URL(req.url).origin;
  if (!['GET', 'HEAD'].includes(req.method) && req.headers.get('origin') !== expected)
    return Response.json({ error: 'Unrecognized request origin' }, { status: 403 });
  const length = Number(req.headers.get('content-length') || 0);
  if (length > 4.4 * 1024 * 1024)
    return Response.json({ error: 'Request exceeds 4 MB upload limit' }, { status: 413 });
  const forwarded = new Headers();
  for (const name of ['content-type', 'cookie', 'origin']) {
    const value = req.headers.get(name);
    if (value) forwarded.set(name, value);
  }
  const ip = process.env.VERCEL ? req.headers.get('x-vercel-forwarded-for') || 'unknown' : 'local';
  forwarded.set('x-ctc-client-ip', ip.split(',')[0].trim());
  try {
    const options: RequestInit & { duplex?: 'half' } = {
      method: req.method,
      headers: forwarded,
      ...(!['GET', 'HEAD'].includes(req.method) ? { body: req.body, duplex: 'half' as const } : {}),
    };
    const upstream = await backendFetch('/api/' + route + new URL(req.url).search, options);
    const responseHeaders = new Headers({ 'Cache-Control': 'private, no-store' });
    for (const name of ['content-type', 'content-disposition', 'x-request-id']) {
      const val = upstream.headers.get(name);
      if (val) responseHeaders.set(name, val);
    }
    for (const cookie of upstream.headers.getSetCookie())
      responseHeaders.append('Set-Cookie', cookie);
    return new Response(upstream.body, { status: upstream.status, headers: responseHeaders });
  } catch {
    console.error(JSON.stringify({ event: 'backend_proxy_failed', route }));
    return Response.json(
      { error: 'The service is temporarily unavailable. Please try again.' },
      { status: 502 },
    );
  }
}
export const GET = proxy;
export const POST = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
