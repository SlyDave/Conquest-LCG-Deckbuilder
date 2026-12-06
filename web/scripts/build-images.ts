/**
 * Card image pipeline.
 *
 * Converts data/images/{cards,planets,backs,packs}/*.{jpg,png,webp} into WebP at two sizes and writes them,
 * with content-hashed names, to .generated/images/ (git-ignored). Nitro serves that folder
 * at /images/ with `Cache-Control: public, max-age=31536000, immutable` (see nuxt.config.ts),
 * which is safe because every URL changes when its source image changes.
 *
 *   data/images/cards/aunlen.bloodied.jpg
 *     → /images/cards/aunlen.bloodied.<hash>.thumb.webp  (240px wide)
 *     → /images/cards/aunlen.bloodied.<hash>.full.webp   (730px wide)
 *
 * .generated/image-manifest.json maps "<kind>/<name>" → hash; the app reads it through
 * app/utils/card-images.ts, the single place that builds image URLs.
 *
 * Incremental: a cache keyed on source size + mtime skips unchanged files, so restarts are fast.
 * Run with `bun scripts/build-images.ts` (runs before dev and build).
 */
import { createHash } from 'node:crypto'
import { mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises'
import { availableParallelism } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

/** Bump when sizes or encoder settings change so every URL (and cache entry) changes. */
const PIPELINE_VERSION = 2

export const IMAGE_KINDS = ['cards', 'planets', 'backs', 'packs'] as const
/** Source formats; the extension is dropped from the manifest key. */
const SOURCE_EXTENSION = /\.(jpe?g|png|webp)$/i
export const IMAGE_SIZES = {
  thumb: { width: 240, quality: 74 },
  full: { width: 730, quality: 74 },
} as const

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const SOURCE_DIR = join(root, 'data/images')
const OUT_ROOT = join(root, '.generated')
const OUT_DIR = join(OUT_ROOT, 'images')
const MANIFEST_PATH = join(OUT_ROOT, 'image-manifest.json')
const CACHE_PATH = join(OUT_ROOT, 'image-cache.json')

interface CacheEntry {
  size: number
  mtimeMs: number
  hash: string
}
type Cache = { version: number; entries: Record<string, CacheEntry> }

function outputNames(key: string, hash: string): string[] {
  return Object.keys(IMAGE_SIZES).map((size) => `${key}.${hash}.${size}.webp`)
}

async function exists(path: string): Promise<boolean> {
  return stat(path).then(
    () => true,
    () => false,
  )
}

async function convert(source: string, key: string, hash: string): Promise<void> {
  const input = await readFile(source)
  await Promise.all(
    Object.entries(IMAGE_SIZES).map(async ([size, { width, quality }]) => {
      // Fit inside a 5:7 box of the target width so landscape images (rotated backs) stay sane.
      await sharp(input)
        .rotate()
        .resize({
          width,
          height: Math.round((width * 7) / 5),
          fit: 'inside',
          withoutEnlargement: true,
        })
        .webp({ quality, effort: 4 })
        .toFile(join(OUT_DIR, `${key}.${hash}.${size}.webp`))
    }),
  )
}

async function main() {
  const started = performance.now()
  const cache: Cache = await readFile(CACHE_PATH, 'utf8')
    .then((text) => JSON.parse(text) as Cache)
    .catch(() => ({ version: PIPELINE_VERSION, entries: {} }))
  if (cache.version !== PIPELINE_VERSION) cache.entries = {}
  cache.version = PIPELINE_VERSION

  const manifest: Record<string, string> = {}
  const keep = new Set<string>()
  const jobs: { source: string; key: string; size: number; mtimeMs: number }[] = []

  for (const kind of IMAGE_KINDS) {
    await mkdir(join(OUT_DIR, kind), { recursive: true })
    // A kind's folder may not exist yet (pack box art is added by hand).
    const files = (await readdir(join(SOURCE_DIR, kind)).catch(() => []))
      .filter((f) => SOURCE_EXTENSION.test(f))
      .sort()
    for (const file of files) {
      const source = join(SOURCE_DIR, kind, file)
      const key = `${kind}/${file.replace(SOURCE_EXTENSION, '')}`
      const info = await stat(source)
      const cached = cache.entries[key]
      if (
        cached &&
        cached.size === info.size &&
        cached.mtimeMs === info.mtimeMs &&
        (
          await Promise.all(outputNames(key, cached.hash).map((n) => exists(join(OUT_DIR, n))))
        ).every(Boolean)
      ) {
        manifest[key] = cached.hash
        outputNames(key, cached.hash).forEach((n) => keep.add(n))
        continue
      }
      jobs.push({ source, key, size: info.size, mtimeMs: info.mtimeMs })
    }
  }

  let done = 0
  const queue = [...jobs]
  const workers = Array.from({ length: Math.max(1, availableParallelism()) }, async () => {
    for (let job = queue.shift(); job; job = queue.shift()) {
      const bytes = await readFile(job.source)
      const hash = createHash('sha256')
        .update(`v${PIPELINE_VERSION}:`)
        .update(bytes)
        .digest('hex')
        .slice(0, 10)
      const names = outputNames(job.key, hash)
      if (!(await Promise.all(names.map((n) => exists(join(OUT_DIR, n))))).every(Boolean)) {
        await convert(job.source, job.key, hash)
      }
      cache.entries[job.key] = { size: job.size, mtimeMs: job.mtimeMs, hash }
      manifest[job.key] = hash
      names.forEach((n) => keep.add(n))
      done++
      if (done % 100 === 0) console.log(`[images] ${done}/${jobs.length} converted`)
    }
  })
  await Promise.all(workers)

  // Delete outputs no longer referenced (old hashes, removed sources).
  let removed = 0
  for (const kind of IMAGE_KINDS) {
    for (const file of await readdir(join(OUT_DIR, kind))) {
      if (!keep.has(`${kind}/${file}`)) {
        await rm(join(OUT_DIR, kind, file))
        removed++
      }
    }
  }
  cache.entries = Object.fromEntries(
    Object.entries(cache.entries).filter(([key]) => key in manifest),
  )

  const sorted = Object.fromEntries(Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b)))
  const manifestText = `${JSON.stringify(sorted)}\n`
  if ((await readFile(MANIFEST_PATH, 'utf8').catch(() => '')) !== manifestText) {
    await writeFile(MANIFEST_PATH, manifestText)
  }
  await writeFile(CACHE_PATH, JSON.stringify(cache))

  const seconds = ((performance.now() - started) / 1000).toFixed(1)
  console.log(
    `[images] ${Object.keys(manifest).length} images ready (${jobs.length} converted, ${removed} stale removed) in ${seconds}s`,
  )
}

if (import.meta.main) {
  await main().catch((error: unknown) => {
    console.error('[images]', error)
    process.exit(1)
  })
}
