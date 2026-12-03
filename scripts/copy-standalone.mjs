/**
 * Cross-platform post-build copy step (replaces `cp -r`, works on Windows).
 *
 * `next build` with output:"standalone" produces .next/standalone/server.js,
 * but the standalone folder needs static assets, public assets and the
 * SQLite database copied in before `npm run start` will work.
 */
import { cpSync, existsSync } from 'node:fs'
import { join } from 'node:path'

const root = process.cwd()
const standalone = join(root, '.next', 'standalone')

if (!existsSync(standalone)) {
  console.error('[copy-standalone] .next/standalone not found - run `npm run build` first.')
  process.exit(1)
}

// 1. Client-side static assets (JS/CSS chunks produced by the build).
cpSync(join(root, '.next', 'static'), join(standalone, '.next', 'static'), { recursive: true })

// 2. Public assets (images, icons, robots.txt, ...).
if (existsSync(join(root, 'public'))) {
  cpSync(join(root, 'public'), join(standalone, 'public'), { recursive: true })
}

// 3. SQLite database - copied next to the traced Prisma client so the
//    relative DATABASE_URL (file:../db/custom.db) also resolves correctly
//    when running the standalone production server.
const prismaClientDir = join(standalone, 'node_modules', '.prisma')
if (existsSync(prismaClientDir)) {
  cpSync(join(root, 'db'), join(prismaClientDir, 'db'), { recursive: true })
}

console.log('[copy-standalone] Copied static, public and db assets into .next/standalone.')
