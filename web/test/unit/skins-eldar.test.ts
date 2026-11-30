import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const css = (skin: string) =>
  readFileSync(
    fileURLToPath(new URL(`../../app/assets/css/skins/${skin}.css`, import.meta.url)),
    'utf8',
  )

describe.each([
  ['dark-eldar', 'New Rocker'],
  ['eldar', 'Uncial Antiqua'],
])('%s skin stylesheet', (skin, font) => {
  const text = css(skin)

  it('sets its display font on headings only, as a literal family', () => {
    expect(text).toContain(`html[data-skin='${skin}'] .stencil {\n  font-family: '${font}'`)
    expect(text).not.toMatch(/\bbody\b[^{]*\{[^}]*font-family/)
  })

  it('animates only inside a no-preference reduced-motion query', () => {
    const outside = text.replace(
      /@media \(prefers-reduced-motion: no-preference\) \{[\s\S]*?\n\}/g,
      '',
    )
    expect(outside).not.toMatch(/animation:/)
    expect(text).toMatch(/@media \(prefers-reduced-motion: no-preference\)/)
  })

  it('is registered as a font family for @nuxt/fonts', () => {
    const config = readFileSync(
      fileURLToPath(new URL('../../nuxt.config.ts', import.meta.url)),
      'utf8',
    )
    expect(config).toContain(`{ name: '${font}', provider: 'npm' }`)
  })
})
