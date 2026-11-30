import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { THEMES, THEME_GROUPS, isThemeId, themeById } from '../../app/utils/themes'
import {
  AA,
  AA_LARGE,
  DEFAULT_TOKENS,
  INK_DARK,
  INK_LIGHT,
  contrast,
  makeScale,
  themeCss,
  tokensFor,
} from '../../app/utils/theme-palette'

const css = (name: string) =>
  readFileSync(fileURLToPath(new URL(`../../app/assets/css/${name}`, import.meta.url)), 'utf8')

/** Every pairing the site relies on, per theme and colour mode, with its WCAG minimum. */
function checks(id: string) {
  const t = tokensFor(themeById(id))
  const [a, g, p] = [t.scales.ultramarine, t.scales.gilt, t.scales.plasma]
  const list: [string, string, string, number][] = []
  for (const mode of ['dark', 'light'] as const) {
    const m = t[mode]
    const surfaces = {
      bg: m['--ui-bg']!,
      muted: m['--ui-bg-muted']!,
      elevated: m['--ui-bg-elevated']!,
      plate: m['--plate-bg']!,
    }
    for (const [sName, s] of Object.entries(surfaces)) {
      for (const text of ['--ui-text-highlighted', '--ui-text', '--ui-text-toned']) {
        list.push([`${mode} ${text} on ${sName}`, m[text]!, s, AA])
      }
      // Muted text, links and the secondary accent sit on page and plate backgrounds.
      if (sName !== 'muted' || mode === 'light') {
        list.push([`${mode} --ui-text-muted on ${sName}`, m['--ui-text-muted']!, s, AA])
        list.push([`${mode} --ui-primary on ${sName}`, m['--ui-primary']!, s, AA])
        list.push([`${mode} --ui-secondary on ${sName}`, m['--ui-secondary']!, s, AA])
      }
      // Dimmed text is for placeholders and disabled states (large-text/UI minimum).
      list.push([`${mode} --ui-text-dimmed on ${sName}`, m['--ui-text-dimmed']!, s, AA_LARGE])
    }
    if (mode === 'dark') {
      for (const [sName, s] of Object.entries(surfaces)) {
        if (sName === 'muted') continue
        list.push([`dark gilt-400 text on ${sName}`, g[4]!, s, AA])
        list.push([`dark plasma-300 text on ${sName}`, p[3]!, s, AA])
      }
    } else {
      list.push(['light focus ring (ultramarine-700) on bg', a[7]!, m['--ui-bg']!, AA_LARGE])
    }
  }
  const sh = t.shared
  list.push(['primary button', sh['--accent-ink']!, sh['--accent-fill']!, AA])
  list.push(['primary button hover', sh['--accent-ink']!, sh['--accent-fill-hover']!, AA])
  list.push(['primary button active', sh['--accent-ink']!, sh['--accent-fill-active']!, AA])
  list.push(['white on ultramarine-600', INK_LIGHT, a[6]!, AA])
  list.push(['secondary button (ink on gilt-400)', INK_DARK, g[4]!, AA])
  list.push(['secondary button hover (ink on gilt-300)', INK_DARK, g[3]!, AA])
  return list
}

describe('colour maths', () => {
  it('computes WCAG contrast ratios', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 5)
    expect(contrast('#777777', '#ffffff')).toBeCloseTo(4.48, 2)
    expect(contrast('#ffffff', '#ffffff')).toBe(1)
  })

  it('builds ordered 11-step scales through the base colour', () => {
    const scale = makeScale({ hex: '#9a1115', at: 6 })
    expect(scale).toHaveLength(11)
    expect(scale[6]).toBe('#9a1115')
    const lum = scale.map((h) => contrast(h, '#000000'))
    for (let i = 1; i < lum.length; i++) expect(lum[i]).toBeLessThan(lum[i - 1]!)
  })
})

describe('theme catalogue', () => {
  it('has unique ids in known groups, with sources for every faction theme', () => {
    const ids = THEMES.map((t) => t.id)
    expect(new Set(ids).size).toBe(ids.length)
    const groups = THEME_GROUPS.map((g) => g.id)
    for (const t of THEMES) {
      expect(groups).toContain(t.group)
      if (t.id !== 'default') expect(t.sources.length).toBeGreaterThan(0)
    }
  })

  it('includes the requested chapters, clans and every faction', () => {
    const labels = (group: string) => THEMES.filter((t) => t.group === group).map((t) => t.id)
    expect(labels('chapters')).toEqual([
      'ultramarines',
      'blood-angels',
      'blood-ravens',
      'dark-angels',
      'imperial-fists',
      'salamanders',
      'space-wolves',
      'grey-knights',
      'black-templars',
    ])
    expect(labels('clans')).toEqual([
      'goffs',
      'evil-sunz',
      'bad-moons',
      'deathskulls',
      'blood-axes',
      'snakebites',
    ])
    expect(labels('factions')).toEqual([
      'astra-militarum',
      'chaos',
      'dark-eldar',
      'eldar',
      'tau',
      'tyranids',
      'necrons',
    ])
  })

  it('validates theme ids', () => {
    expect(isThemeId('salamanders')).toBe(true)
    expect(isThemeId('khorne')).toBe(false)
    expect(isThemeId(undefined)).toBe(false)
    expect(themeById('nope').id).toBe('default')
  })
})

describe('WCAG AA contrast', () => {
  for (const theme of THEMES) {
    it(`${theme.label} meets AA for text, links and buttons in both modes`, () => {
      const failures = checks(theme.id)
        .map(([name, fg, bg, min]) => ({ name, fg, bg, ratio: contrast(fg, bg), min }))
        .filter((c) => c.ratio < c.min)
        .map((c) => `${c.name}: ${c.fg} on ${c.bg} = ${c.ratio.toFixed(2)} (< ${c.min})`)
      expect(failures).toEqual([])
    })
  }
})

describe('generated CSS', () => {
  it('assets/css/themes.css is up to date (run `bun scripts/build-themes.ts`)', () => {
    expect(css('themes.css')).toBe(themeCss(THEMES))
  })

  it('the default tokens match theme.css', () => {
    const theme = css('theme.css')
    const scales = DEFAULT_TOKENS.scales
    for (const [name, list] of Object.entries(scales)) {
      const shades = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]
      list.forEach((hex, i) => expect(theme).toContain(`--color-${name}-${shades[i]}: ${hex};`))
    }
    for (const [key, value] of Object.entries(DEFAULT_TOKENS.dark)) {
      if (key === '--ui-primary' || key === '--ui-secondary') continue
      expect(theme).toContain(`${key}: ${value};`)
    }
  })
})
