import { afterEach, describe, it, expect, vi } from 'vitest';
import { storeImage } from '../../backend/src/lib/storage';
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
describe('Production storage boundary', () => {
  it('rejects local disk uploads in production', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('STORAGE_PROVIDER', 'local');
    await expect(storeImage(Buffer.from('test'))).rejects.toThrow(
      'Production requires Cloudinary or S3',
    );
  });
  it('uses authenticated Cloudinary uploads without sending the API secret', async () => {
    vi.stubEnv('STORAGE_PROVIDER', 'cloudinary');
    vi.stubEnv('CLOUDINARY_CLOUD_NAME', 'test-environment');
    vi.stubEnv('CLOUDINARY_API_KEY', 'test-public-key');
    vi.stubEnv('CLOUDINARY_API_SECRET', 'private-test-secret');
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          public_id: 'ctc/test-image',
          secure_url: 'https://res.cloudinary.com/test-environment/image/upload/test.webp',
        }),
        { status: 200 },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);
    const asset = await storeImage(Buffer.from('test-webp'));
    expect(asset.provider).toBe('cloudinary');
    expect(asset.url).toMatch(/^https:\/\/res.cloudinary.com\//);
    const form = fetchMock.mock.calls[0][1].body as FormData;
    expect(form.get('signature')).toMatch(/^[a-f0-9]{64}$/);
    expect(form.get('api_key')).toBe('test-public-key');
    expect([...form.values()].join(' ')).not.toContain('private-test-secret');
  });
  it('does not report cloud upload success when the provider rejects it', async () => {
    vi.stubEnv('STORAGE_PROVIDER', 'cloudinary');
    vi.stubEnv('CLOUDINARY_API_SECRET', 'test-secret');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('Rejected', { status: 403 })));
    await expect(storeImage(Buffer.from('test'))).rejects.toThrow('Cloud image upload failed');
  });
});
