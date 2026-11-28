import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { Client } from 'pg';
import { hash } from 'bcryptjs';
import { PrismaClient } from '../../src/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
export default async function setup() {
  const url = new URL(process.env.TEST_DATABASE_URL!);
  if (!url.pathname.endsWith('_test')) throw new Error('E2E requires a database name ending _test');
  if (['localhost', '127.0.0.1'].includes(url.hostname)) {
    const admin = new URL(url);
    admin.pathname = '/postgres';
    const c = new Client({ connectionString: admin.toString() });
    await c.connect();
    const name = url.pathname.slice(1);
    if (!/^[a-z0-9_]+$/.test(name)) throw new Error('Unsafe test DB name');
    if (!(await c.query('SELECT 1 FROM pg_database WHERE datname=$1', [name])).rowCount)
      await c.query(`CREATE DATABASE "${name}"`);
    await c.end();
  }
  const env = { ...process.env, DATABASE_URL: url.toString() };
  const node = process.execPath;
  execFileSync(node, ['node_modules/prisma/build/index.js', 'migrate', 'deploy'], {
    env,
    stdio: 'pipe',
  });
  execFileSync(node, ['--import', 'tsx', 'prisma/seed.ts'], { env, stdio: 'pipe' });
  const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: url.toString() }) });
  process.env.E2E_ADMIN_PASSWORD = randomBytes(24).toString('hex');
  process.env.E2E_EDITOR_PASSWORD = randomBytes(24).toString('hex');
  for (const [role, email, password] of [
    ['ADMIN', 'ctc-admin@example.invalid', process.env.E2E_ADMIN_PASSWORD],
    ['EDITOR', 'ctc-editor@example.invalid', process.env.E2E_EDITOR_PASSWORD],
  ] as const) {
    await db.adminUser.upsert({
      where: { email },
      create: { name: 'Test ' + role, email, role, passwordHash: await hash(password, 12) },
      update: { passwordHash: await hash(password, 12), active: true },
    });
  }
  await db.rateLimit.deleteMany();
  await db.$disconnect();
}
