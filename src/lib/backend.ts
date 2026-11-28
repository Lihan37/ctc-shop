import 'server-only';
import { headers } from 'next/headers';
export function backendConfig() {
  const raw = process.env.BACKEND_URL;
  const secret = process.env.API_PROXY_SECRET;
  if (!raw || !secret || secret.length < 32)
    throw new Error('Configure BACKEND_URL and API_PROXY_SECRET for the frontend');
  const url = new URL(raw);
  if (
    url.pathname !== '/' ||
    url.username ||
    url.password ||
    !['https:', 'http:'].includes(url.protocol)
  )
    throw new Error('BACKEND_URL must be an HTTP(S) origin');
  if (process.env.VERCEL && url.protocol !== 'https:')
    throw new Error('Vercel requires an HTTPS backend');
  return { origin: url.origin, secret };
}
export async function backendFetch(path: string, options: RequestInit = {}) {
  if (!path.startsWith('/api/') || path.includes('..') || path.startsWith('//'))
    throw new Error('Invalid API path');
  const { origin, secret } = backendConfig();
  const outgoing = new Headers(options.headers);
  outgoing.set('x-ctc-proxy-key', secret);
  return fetch(origin + path, {
    ...options,
    headers: outgoing,
    cache: 'no-store',
    redirect: 'manual',
    signal: options.signal || AbortSignal.timeout(25000),
  });
}
export async function backendRead<T>(
  resource: string,
  params: Record<string, string | number | boolean | undefined> = {},
  authenticated = false,
): Promise<T> {
  const query = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined) query.set(k, String(v));
  const header = new Headers();
  if (authenticated) {
    const cookie = (await headers()).get('cookie');
    if (cookie) header.set('cookie', cookie);
  }
  const response = await backendFetch('/api/public/' + resource + '?' + query, { headers: header });
  if (!response.ok) throw new Error('Content API request failed (' + response.status + ')');
  return response.json() as Promise<T>;
}
