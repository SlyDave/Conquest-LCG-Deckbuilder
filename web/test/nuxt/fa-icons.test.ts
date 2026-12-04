import { readdir, readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  FA_STYLES,
  loadIcon,
  readAllowlist,
  toSvg,
  type FaStyle,
} from '../../scripts/build-fa-icons'

const root = resolve(__dirname, '../..')

async function sourceFiles(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true })
  const files = await Promise.all(
    entries.map((e) => {
      const path = join(dir, e.name)
      if (e.isDirectory()) return sourceFiles(path)
      return /\.(vue|ts)$/.test(e.name) ? [path] : []
    }),
  )
  return files.flat()
}

describe('Font Awesome allowlist', () => {
  it('resolves every allowlisted icon from the installed Pro packages', async () => {
    const allowlist = await readAllowlist()
    for (const [style, names] of Object.entries(allowlist) as [FaStyle, string[]][]) {
      expect(FA_STYLES[style], `unknown style ${style}`).toBeDefined()
      for (const name of names) {
        const svg = toSvg(loadIcon(style, name))
        expect(svg).toMatch(/^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" viewBox="0 0 \d+ \d+">/)
        expect(svg).toContain('fill="currentColor"')
      }
    }
  })

  it('includes every FA icon referenced in the app', async () => {
    const allowlist = await readAllowlist()
    const prefixToStyle = Object.fromEntries(
      Object.entries(FA_STYLES).map(([style, { prefix }]) => [prefix, style as FaStyle]),
    )
    const missing: string[] = []
    for (const file of await sourceFiles(join(root, 'app'))) {
      const text = await readFile(file, 'utf8')
      for (const [, prefix, name] of text.matchAll(/i-(fas|far|fal|fad)-([a-z0-9-]+)/g)) {
        const style = prefixToStyle[prefix!]!
        if (!allowlist[style]?.includes(name!)) missing.push(`${prefix}-${name} (${file})`)
      }
    }
    expect(missing).toEqual([])
  })

  it('renders duotone icons with a translucent secondary layer', () => {
    expect(toSvg(loadIcon('duotone', 'skull'))).toContain('opacity=".4"')
  })
})
