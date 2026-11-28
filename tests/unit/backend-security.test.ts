import { describe, it, expect, vi, afterEach } from 'vitest';
vi.mock('../../backend/src/lib/db', () => ({ db: {} }));
import { assertTrustedProxy, checkOrigin, sessionCookie } from '../../backend/src/lib/auth';
import { validateBackendEnv } from '../../backend/src/lib/env';
afterEach(() => vi.unstubAllEnvs());
describe('Split deployment security', () => {
  it('rejects direct backend calls even with a forged browser origin', () => {
    vi.stubEnv('API_PROXY_SECRET', 's'.repeat(64));
    expect(() =>
      assertTrustedProxy(
        new Request('https://backend.invalid/api/admin/pages', {
          headers: { origin: 'https://frontend.invalid' },
        }),
      ),
    ).toThrow('Trusted API proxy');
  });
  it('accepts only the exact shared server credential', () => {
    vi.stubEnv('API_PROXY_SECRET', 's'.repeat(64));
    expect(() =>
      assertTrustedProxy(
        new Request('https://backend.invalid/api/admin/pages', {
          headers: { 'x-ctc-proxy-key': 's'.repeat(64) },
        }),
      ),
    ).not.toThrow();
    expect(() =>
      assertTrustedProxy(
        new Request('https://backend.invalid/api/admin/pages', {
          headers: { 'x-ctc-proxy-key': 's' },
        }),
      ),
    ).toThrow();
  });
  it('requires exact CSRF origin matches', () => {
    vi.stubEnv('CORS_ORIGIN', 'https://ctc.example.invalid');
    expect(() =>
      checkOrigin(
        new Request('https://backend.invalid', {
          headers: { origin: 'https://ctc.example.invalid.attacker.invalid' },
        }),
      ),
    ).toThrow();
    expect(() =>
      checkOrigin(
        new Request('https://backend.invalid', {
          headers: { origin: 'https://ctc.example.invalid' },
        }),
      ),
    ).not.toThrow();
  });
  it('uses host-only HttpOnly Secure cookies in production', () => {
    vi.stubEnv('NODE_ENV', 'production');
    const value = sessionCookie('token', new Date());
    expect(value).toContain('HttpOnly');
    expect(value).toContain('SameSite=Lax');
    expect(value).toContain('Secure');
    expect(value).not.toContain('Domain=');
  });
  it('refuses production local storage, wildcard CORS and missing secrets', () => {
    const values = {
      NODE_ENV: 'production' as const,
      DATABASE_URL: 'postgresql://configured-by-owner',
      FRONTEND_URL: 'https://frontend.example.invalid',
      CORS_ORIGIN: 'https://frontend.example.invalid',
      API_PROXY_SECRET: 's'.repeat(64),
      STORAGE_PROVIDER: 'local',
    };
    expect(() => validateBackendEnv(values)).toThrow('Cloudinary');
    expect(() => validateBackendEnv({ ...values, CORS_ORIGIN: '*' })).toThrow();
    expect(() => validateBackendEnv({ ...values, API_PROXY_SECRET: '' })).toThrow();
  });
});
