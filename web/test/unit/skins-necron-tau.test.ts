import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const css = (id: string) =>
  readFileSync(
    fileURLToPath(new URL(`../../app/assets/css/skins/${id}.css`, import.meta.url)),
    'utf8',
  )

describe.each([
  { id: 'necron', font: 'Oxanium' },
  { id: 'tau', font: 'Michroma' },
])('$id skin stylesheet', ({ id, font }) => {
  const text = css(id)

  it('uses its display font only for headings and the wordmark', () => {
    const uses = [...text.matchAll(/^\s*([^{}\n]+)\{[^}]*font-family:\s*'([^']+)'/gm)]
    expect(uses.length).toBeGreaterThan(0)
    for (const [, selector, family] of uses) {
      expect(family).toBe(font)
      expect(selector).toMatch(/stencil|wordmark/)
    }
  })

  it('keeps every animation behind prefers-reduced-motion', () => {
    const motion = text.indexOf('@media (prefers-reduced-motion: no-preference)')
    expect(motion).toBeGreaterThan(-1)
    for (const m of text.matchAll(/animation:/g)) expect(m.index).toBeGreaterThan(motion)
  })

  it('styles light mode as well as dark', () => {
    expect(text).toContain(`html[data-skin='${id}']:not(.dark)`)
  })
})
