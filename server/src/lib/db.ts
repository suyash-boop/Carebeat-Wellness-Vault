import { PrismaPg } from '@prisma/adapter-pg';

import { env } from '../config/env.js';
import { PrismaClient } from '../generated/prisma/client.js';

const adapter = new PrismaPg({ connectionString: env.DATABASE_URL });

/** Single shared Prisma client for the process. */
export const db = new PrismaClient({ adapter });

export async function pingDatabase(): Promise<void> {
  await db.$queryRaw`SELECT 1`;
}
