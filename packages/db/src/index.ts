/**
 * @replai/db — PrismaClient Singleton
 *
 * Exports a single PrismaClient instance to be shared across the application.
 * In development, stores the client on `globalThis` to avoid creating multiple
 * instances during hot-reloads.
 */

import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

export { PrismaClient } from '@prisma/client';
export default prisma;
