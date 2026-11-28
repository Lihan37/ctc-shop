import { headers } from 'next/headers';
import { backendFetch } from './backend';
import type { UserRecord } from './api-types';
export async function currentUser(): Promise<UserRecord | null> {
  const cookie = (await headers()).get('cookie');
  if (!cookie || !cookie.includes('ctc_session=')) return null;
  const response = await backendFetch('/api/auth/me', { headers: { cookie } });
  if (!response.ok) throw new Error('Session service unavailable');
  return response.json();
}
