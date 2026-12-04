/**
 * Builds a local icon collection from the installed Font Awesome Pro packages.
 *
 * Reads the allowlist in app/icons/fa-icons.json and writes one SVG per icon to
 * .generated/icons/<prefix>/<name>.svg, which nuxt.config.ts registers as @nuxt/icon
 * custom collections (`i-fas-*`, `i-far-*`, `i-fal-*`, `i-fad-*`).
 *
 * The output is git-ignored: Font Awesome Pro SVGs must never be committed.
 * Run with `bun scripts/build-fa-icons.ts` (also runs on postinstall, dev and build).
 */
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const FA_STYLES = {
  solid: { prefix: 'fas', pkg: '@fortawesome/pro-solid-svg-icons' },
  regular: { prefix: 'far', pkg: '@fortawesome/pro-regular-svg-icons' },
  light: { prefix: 'fal', pkg: '@fortawesome/pro-light-svg-icons' },
  duotone: { prefix: 'fad', pkg: '@fortawesome/pro-duotone-svg-icons' },
} as const

export type FaStyle = keyof typeof FA_STYLES
export type FaAllowlist = Partial<Record<FaStyle, string[]>>

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
export const ALLOWLIST_PATH = join(root, 'app/icons/fa-icons.json')
export const OUTPUT_DIR = join(root, '.generated/icons')

const require = createRequire(import.meta.url)

/** `arrow-up-right-from-square` → `faArrowUpRightFromSquare` */
export function exportName(kebab: string): string {
  return (
    'fa' +
    kebab
      .split('-')
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join('')
  )
}

interface FaDefinition {
  icon: [number, number, unknown, string, string | string[]]
}

/** Loads one icon definition, or throws a readable error if it is not in the package. */
export function loadIcon(style: FaStyle, name: string): FaDefinition {
  const { pkg } = FA_STYLES[style]
  const file = `${pkg}/${exportName(name)}.js`
  let mod: { definition?: FaDefinition }
  try {
    mod = require(file)
  } catch {
    throw new Error(`Font Awesome icon "${name}" (${style}) not found in ${pkg}`)
  }
  if (!mod.definition) throw new Error(`No definition exported by ${file}`)
  return mod.definition
}

/** Renders a definition as a standalone SVG that inherits `currentColor`. */
export function toSvg(def: FaDefinition): string {
  const [width, height, , , pathData] = def.icon
  const paths = Array.isArray(pathData)
    ? // Duotone: [secondary, primary]; the secondary layer is drawn at 40% opacity.
      pathData
        .map((d, i) =>
          d
            ? `<path fill="currentColor"${i === 0 && pathData.length > 1 ? ' opacity=".4"' : ''} d="${d}"/>`
            : '',
        )
        .join('')
    : `<path fill="currentColor" d="${pathData}"/>`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">${paths}</svg>\n`
}

export async function readAllowlist(path = ALLOWLIST_PATH): Promise<FaAllowlist> {
  return JSON.parse(await readFile(path, 'utf8')) as FaAllowlist
}

export async function buildFaIcons(
  allowlist: FaAllowlist,
  outDir = OUTPUT_DIR,
): Promise<{ written: number; total: number }> {
  let written = 0
  let total = 0
  const errors: string[] = []
  for (const [style, { prefix }] of Object.entries(FA_STYLES) as [
    FaStyle,
    (typeof FA_STYLES)[FaStyle],
  ][]) {
    const dir = join(outDir, prefix)
    await mkdir(dir, { recursive: true })
    const wanted = new Set(allowlist[style] ?? [])
    for (const name of wanted) {
      try {
        const svg = toSvg(loadIcon(style, name))
        const target = join(dir, `${name}.svg`)
        const existing = await readFile(target, 'utf8').catch(() => null)
        if (existing !== svg) {
          await writeFile(target, svg)
          written++
        }
        total++
      } catch (error) {
        errors.push((error as Error).message)
      }
    }
    // Remove icons that have dropped out of the allowlist.
    for (const file of await readdir(dir)) {
      if (file.endsWith('.svg') && !wanted.has(file.slice(0, -4))) await rm(join(dir, file))
    }
  }
  if (errors.length) throw new Error(errors.join('\n'))
  return { written, total }
}

if (import.meta.main) {
  try {
    const { written, total } = await buildFaIcons(await readAllowlist())
    console.log(`[fa-icons] ${total} icons ready (${written} written) in .generated/icons`)
  } catch (error) {
    console.error(`[fa-icons] ${(error as Error).message}`)
    process.exit(1)
  }
}
