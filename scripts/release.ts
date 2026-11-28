import 'dotenv/config';
import { execFileSync } from 'node:child_process';
import { z } from 'zod';
import { PrismaClient } from '../src/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

// Runs inside Railway's private network. No resets, db push, or account overwrites.
execFileSync(process.execPath, ['node_modules/prisma/build/index.js', 'migrate', 'deploy'], {
  stdio: 'inherit',
  env: process.env,
});
if (process.env.CTC_INITIALIZE_CONTENT === 'true') {
  execFileSync(process.execPath, ['--import', 'tsx', 'prisma/seed.ts'], {
    stdio: 'inherit',
    env: process.env,
  });
  if (process.env.ADMIN_PASSWORD_HASH) {
    const input = z
      .object({
        ADMIN_EMAIL: z.email(),
        ADMIN_PASSWORD_HASH: z.string().regex(/^\$2[aby]\$12\$[./A-Za-z0-9]{53}$/),
        ADMIN_NAME: z.string().min(1).default('CTC Administrator'),
      })
      .parse(process.env);
    const db = new PrismaClient({
      adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
    });
    try {
      const email = input.ADMIN_EMAIL.toLowerCase();
      const existing = await db.adminUser.findUnique({ where: { email } });
      if (!existing) {
        await db.$transaction(async (tx) => {
          const user = await tx.adminUser.create({
            data: {
              email,
              name: input.ADMIN_NAME,
              passwordHash: input.ADMIN_PASSWORD_HASH,
              role: 'ADMIN',
            },
          });
          await tx.auditLog.create({
            data: {
              actorId: user.id,
              action: 'INITIAL_ADMIN_SETUP',
              entity: 'user',
              entityId: user.id,
            },
          });
        });
        console.log('Initial administrator created.');
      } else console.log('Existing administrator preserved.');
    } finally {
      await db.$disconnect();
    }
  }
}
// Remove only the explicitly labeled fixtures created by verify-live before promotion.
// No real catalogue or customer record matches these combined markers.
if (process.env.CTC_CLEAN_VERIFICATION === 'true') {
  const db = new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
  });
  try {
    await db.$transaction(async (tx) => {
      const products = await tx.product.deleteMany({
        where: {
          name: { startsWith: 'Deployment verification ' },
          description:
            'Explicit temporary deployment verification record; not a commercial product.',
          status: 'ARCHIVED',
        },
      });
      const categories = await tx.category.deleteMany({
        where: {
          name: { startsWith: 'Deployment verification ' },
          description: 'Explicit deployment test record',
          visible: false,
          products: { none: {} },
        },
      });
      const enquiries = await tx.enquiry.deleteMany({
        where: {
          name: { startsWith: 'Deployment verification ' },
          company: 'CTC deployment verification',
          message: 'Explicit deployment test enquiry. No customer order.',
          status: 'CLOSED',
        },
      });
      console.log(
        JSON.stringify({
          event: 'verification_cleanup',
          products: products.count,
          categories: categories.count,
          enquiries: enquiries.count,
        }),
      );
    });
  } finally {
    await db.$disconnect();
  }
}
