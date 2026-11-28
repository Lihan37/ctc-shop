import 'dotenv/config';
import { PrismaClient } from '../src/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { hash } from 'bcryptjs';
import { z } from 'zod';
const config = z
  .object({
    ADMIN_EMAIL: z.email(),
    ADMIN_PASSWORD: z
      .string()
      .min(14)
      .max(72)
      .refine((s) => Buffer.byteLength(s) <= 72),
    ADMIN_NAME: z.string().min(1),
  })
  .parse(process.env);
const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});
try {
  await db.adminUser.create({
    data: {
      email: config.ADMIN_EMAIL.toLowerCase(),
      name: config.ADMIN_NAME,
      role: 'ADMIN',
      passwordHash: await hash(config.ADMIN_PASSWORD, 12),
    },
  });
  console.log('Administrator created. Remove ADMIN_PASSWORD from your environment.');
} finally {
  await db.$disconnect();
}
