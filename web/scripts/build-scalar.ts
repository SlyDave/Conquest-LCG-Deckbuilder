/**
 * Copies the Scalar API reference viewer's self-contained browser bundle out of node_modules
 * into .generated/scalar/ (git-ignored), which Nitro serves at /_scalar/ (see nuxt.config.ts).
 * /api/docs then loads it from this site instead of a CDN. Runs before dev and build.
 */
import { copyFile, mkdir } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
export const SCALAR_OUT_DIR = join(root, '.generated/scalar')
/** The file name /api/docs loads (served at /_scalar/<name>). */
export const SCALAR_BUNDLE_FILE = 'api-reference.js'

export async function buildScalar(): Promise<string> {
  const require = createRequire(join(root, 'package.json'))
  const pkg = require.resolve('@scalar/api-reference/package.json')
  const source = join(dirname(pkg), 'dist/browser/standalone.js')
  await mkdir(SCALAR_OUT_DIR, { recursive: true })
  const target = join(SCALAR_OUT_DIR, SCALAR_BUNDLE_FILE)
  await copyFile(source, target)
  return target
}

if (import.meta.main) {
  const target = await buildScalar()
  console.info(`[scalar] API reference bundle ready at ${target}`)
}
