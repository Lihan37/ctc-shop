import { createHash, randomUUID } from 'node:crypto';
import { mkdir, writeFile, unlink } from 'node:fs/promises';
import path from 'node:path';
import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
const provider = () => process.env.STORAGE_PROVIDER || 'local';
function s3() {
  return new S3Client({
    region: process.env.S3_REGION || 'auto',
    endpoint: process.env.S3_ENDPOINT,
    credentials: {
      accessKeyId: process.env.S3_ACCESS_KEY_ID!,
      secretAccessKey: process.env.S3_SECRET_ACCESS_KEY!,
    },
  });
}
function signature(params: Record<string, string>) {
  if (!process.env.CLOUDINARY_API_SECRET) throw new Error('Cloudinary credentials not configured');
  return createHash('sha256')
    .update(
      Object.keys(params)
        .sort()
        .map((k) => `${k}=${params[k]}`)
        .join('&') + process.env.CLOUDINARY_API_SECRET,
    )
    .digest('hex');
}
export async function storeImage(buffer: Buffer) {
  const key = `ctc/${randomUUID()}`;
  if (provider() === 'cloudinary') {
    const params = { public_id: key, timestamp: String(Math.floor(Date.now() / 1000)) };
    const form = new FormData();
    form.append('file', new Blob([new Uint8Array(buffer)], { type: 'image/webp' }));
    for (const [k, v] of Object.entries(params)) form.append(k, v);
    form.append('api_key', process.env.CLOUDINARY_API_KEY!);
    form.append('signature', signature(params));
    const r = await fetch(
      `https://api.cloudinary.com/v1_1/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload`,
      { method: 'POST', body: form },
    );
    if (!r.ok) throw new Error('Cloud image upload failed');
    const j = await r.json();
    return { key: j.public_id as string, url: j.secure_url as string, provider: 'cloudinary' };
  }
  if (provider() === 's3') {
    await s3().send(
      new PutObjectCommand({
        Bucket: process.env.S3_BUCKET,
        Key: key + '.webp',
        Body: buffer,
        ContentType: 'image/webp',
        CacheControl: 'public,max-age=31536000,immutable',
      }),
    );
    return { key: key + '.webp', url: `${process.env.S3_PUBLIC_URL}/${key}.webp`, provider: 's3' };
  }
  if (process.env.NODE_ENV === 'production')
    throw new Error('Production requires Cloudinary or S3 persistent media storage');
  const filename = key.slice(4) + '.webp';
  await mkdir(path.join(process.cwd(), 'public/uploads'), { recursive: true });
  await writeFile(path.join(process.cwd(), 'public/uploads', filename), buffer);
  return { key: filename, url: '/uploads/' + filename, provider: 'local' };
}
export async function deleteImage(asset: { key: string; provider: string }) {
  if (asset.provider === 'cloudinary') {
    const params = {
      public_id: asset.key,
      timestamp: String(Math.floor(Date.now() / 1000)),
      invalidate: 'true',
    };
    const body = new URLSearchParams({
      ...params,
      api_key: process.env.CLOUDINARY_API_KEY!,
      signature: signature(params),
    });
    const r = await fetch(
      `https://api.cloudinary.com/v1_1/${process.env.CLOUDINARY_CLOUD_NAME}/image/destroy`,
      { method: 'POST', body },
    );
    if (!r.ok) throw new Error('Cloud image deletion failed');
  } else if (asset.provider === 's3') {
    await s3().send(new DeleteObjectCommand({ Bucket: process.env.S3_BUCKET, Key: asset.key }));
  } else {
    if (!/^[a-f0-9-]+\.webp$/.test(asset.key)) throw new Error('Unsafe media key');
    await unlink(path.join(process.cwd(), 'public/uploads', asset.key));
  }
}
