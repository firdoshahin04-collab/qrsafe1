import { PrismaClient } from '@prisma/client'
import { applyNormalizedDatabaseUrl } from '@/lib/prisma-url'

// Make the SQLite path portable across machines (see prisma-url.ts).
applyNormalizedDatabaseUrl()

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const db =
  globalForPrisma.prisma ??
  new PrismaClient()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db