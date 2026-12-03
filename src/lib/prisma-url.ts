/**
 * Makes the SQLite DATABASE_URL portable across machines.
 *
 * Prisma resolves relative `file:` URLs against the schema directory that
 * was recorded when the client was generated. That baked-in path silently
 * breaks when the project is downloaded to another computer, installed
 * with a different package manager, or run from the standalone build.
 *
 * This helper rewrites a relative DATABASE_URL into an absolute path by
 * locating the project's prisma/schema.prisma (walking up from the current
 * working directory), then joining the relative path exactly like the
 * Prisma CLI does. Absolute URLs are left untouched.
 *
 * Used by src/lib/db.ts (app runtime) and the seed/maintenance scripts so
 * every process hits the same <project>/db/custom.db file.
 */
import { existsSync } from 'node:fs'
import path from 'node:path'

export function normalizeDatabaseUrl(): string {
  const url = process.env.DATABASE_URL
  if (!url || !url.startsWith('file:')) return url ?? ''
  const raw = url.slice('file:'.length)
  if (path.isAbsolute(raw)) return url

  // Find the project root by locating prisma/schema.prisma upward from cwd.
  let dir = process.cwd()
  for (let up = 0; up < 6 && dir !== path.dirname(dir); up++) {
    const schemaDir = path.join(dir, 'prisma')
    if (existsSync(path.join(schemaDir, 'schema.prisma'))) {
      return `file:${path.join(schemaDir, raw)}`
    }
    dir = path.dirname(dir)
  }
  // Fallback: resolve against cwd (Prisma's documented behaviour).
  return `file:${path.resolve(raw)}`
}

/** Normalizes process.env.DATABASE_URL in place. Call before using PrismaClient. */
export function applyNormalizedDatabaseUrl(): void {
  process.env.DATABASE_URL = normalizeDatabaseUrl()
}
