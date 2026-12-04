import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { THEMES } from '../../app/utils/themes'
import {
  DEFAULT_SKIN,
  SKINS,
  SKIN_IDS,
  SKIN_PARTS,
  THEME_SKINS,
  isSkinId,
  skinById,
  skinForTheme,
} from '../../app/utils/skins'

const dir = (rel: string) => fileURLToPath(new URL(`../../app/${rel}`, import.meta.url))

describe('faction skins', () => {
  it('describes every skin once', () => {
    expect(SKINS.map((s) => s.id)).toEqual([...SKIN_IDS])
    expect(skinById('ork').label).toBe('Ork kustom')
    expect(skinById('nonsense').id).toBe(DEFAULT_SKIN)
    expect(isSkinId('ork')).toBe(true)
    expect(isSkinId('squats')).toBe(false)
  })

  it('maps every Ork clan to the ork skin', () => {
    for (const t of THEMES.filter((t) => t.group === 'clans')) {
      expect(skinForTheme(t.id)).toBe('ork')
    }
  })

  it('keeps the default, Space Marine chapters and Astra Militarum imperial', () => {
    const imperial = THEMES.filter(
      (t) => t.group !== 'clans' && (t.group !== 'factions' || t.id === 'astra-militarum'),
    )
    expect(imperial.length).toBeGreaterThan(9)
    for (const t of imperial) expect(skinForTheme(t.id)).toBe('imperial')
  })

  it('gives each other faction theme its own skin', () => {
    expect(skinForTheme('necrons')).toBe('necron')
    expect(skinForTheme('tyranids')).toBe('tyranid')
    expect(skinForTheme('chaos')).toBe('chaos')
    expect(skinForTheme('dark-eldar')).toBe('dark-eldar')
    expect(skinForTheme('eldar')).toBe('eldar')
    expect(skinForTheme('tau')).toBe('tau')
  })

  it('falls back to imperial for unknown or missing themes', () => {
    expect(skinForTheme('khorne-berzerkers')).toBe('imperial')
    expect(skinForTheme(undefined)).toBe('imperial')
    expect(skinForTheme(null)).toBe('imperial')
  })

  it('only maps real themes to real skins', () => {
    const ids = THEMES.map((t) => t.id)
    for (const [theme, skin] of Object.entries(THEME_SKINS)) {
      expect(ids).toContain(theme)
      expect(SKIN_IDS).toContain(skin)
    }
  })

  it('keeps skin files to known skins and part names', () => {
    for (const skin of readdirSync(dir('components/skins'), { withFileTypes: true })) {
      if (!skin.isDirectory()) continue
      expect(SKIN_IDS).toContain(skin.name)
      for (const file of readdirSync(dir(`components/skins/${skin.name}`))) {
        expect(SKIN_PARTS).toContain(file.replace(/\.vue$/, ''))
      }
    }
    for (const file of readdirSync(dir('assets/css/skins'))) {
      const id = file.replace(/\.css$/, '')
      expect(SKIN_IDS).toContain(id)
      // Every rule outside @keyframes and the skin's own classes is scoped to its skin.
      const css = readFileSync(dir(`assets/css/skins/${file}`), 'utf8')
      expect(css).toContain(`html[data-skin='${id}']`)
    }
  })
})
