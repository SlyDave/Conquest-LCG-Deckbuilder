import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { RELEASE_SYMBOLS } from '../../app/utils/glyphs'

const cycles = JSON.parse(
  readFileSync(resolve(import.meta.dirname, '../../data/seed/cycles.json'), 'utf8'),
) as { slug: string }[]

describe('release symbols', () => {
  it('has a set symbol for every cycle, and none for cycles that do not exist', () => {
    const slugs = cycles.map((c) => c.slug).sort()
    expect(Object.keys(RELEASE_SYMBOLS).sort()).toEqual(slugs)
  })

  it('gives every symbol path data that starts with a move and has no NaN', () => {
    for (const [slug, glyph] of Object.entries(RELEASE_SYMBOLS)) {
      const paths = [...(glyph.fill ?? []), ...(glyph.stroke ?? [])]
      expect(paths.length, slug).toBeGreaterThan(0)
      for (const d of paths) {
        expect(d.trimStart().startsWith('M'), slug).toBe(true)
        expect(d, slug).not.toMatch(/NaN|undefined/)
      }
    }
  })
})
