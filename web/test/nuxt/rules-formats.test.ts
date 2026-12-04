import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { FFG_CYCLES } from '#shared/rules/formats'
import { PLEDGE_RULES, WARLORD_RULES } from '#shared/rules/warlordRules'
import {
  compareFormats,
  parseRulesTab,
  pledgeExceptions,
  pledgesAllowed,
  RULE_CARDS,
  rulesFormats,
  warlordExceptions,
  type ApiFormatSummary,
} from '~/utils/rules-formats'

const seed = <T>(file: string): T =>
  JSON.parse(readFileSync(resolve(process.cwd(), 'data/seed', file), 'utf8'))

describe('rules tabs', () => {
  it('reads the tab from ?format=, defaulting to Apoka', () => {
    expect(parseRulesTab('ffg')).toBe('ffg')
    expect(parseRulesTab('anything-goes')).toBe('anything-goes')
    expect(parseRulesTab('compare')).toBe('compare')
    expect(parseRulesTab(['compare', 'ffg'])).toBe('compare')
    expect(parseRulesTab('standard')).toBe('apoka')
    expect(parseRulesTab(undefined)).toBe('apoka')
  })

  it('builds the three formats from the shared engine when the API has not answered', () => {
    const formats = rulesFormats()
    expect(formats.map((f) => f.slug)).toEqual(['ffg', 'apoka', 'anything-goes'])
    const [ffg, apoka, anything] = formats
    expect(ffg).toMatchObject({ officialOnly: true, banMode: 'ignore', errata: 'none' })
    expect(apoka).toMatchObject({ officialOnly: false, banMode: 'warn', isDefault: true })
    expect(anything).toMatchObject({ officialOnly: false, errata: 'optional' })
    expect(formats.every((f) => f.minimumDeckSize === 50 && f.bannedCount === null)).toBe(true)
  })

  it('takes ban counts and settings from the formats API', () => {
    const api: ApiFormatSummary[] = [
      {
        slug: 'apoka',
        name: 'Apoka',
        bannedCount: 15,
        isDefault: true,
        rules: {
          allowedPacks: null,
          banMode: 'warn',
          errata: 'latest',
          minimumDeckSize: 60,
          maxCopies: 3,
          deckNameMax: 27,
          pledgeCountsTowardsMinimum: true,
        },
      },
    ]
    const apoka = rulesFormats(api)[1]!
    expect(apoka.bannedCount).toBe(15)
    expect(apoka.minimumDeckSize).toBe(60)
    const row = compareFormats(rulesFormats(api)).find((r) => r.key === 'bans')!
    expect(row.values.apoka).toMatch(/^15 cards\. Banned cards may be put in a deck/)
  })

  it('keeps Apoka cards out of the FFG tab', () => {
    const [ffg, apoka] = rulesFormats()
    expect(warlordExceptions(ffg!).map((w) => w.slug)).toEqual(['commander-starblaze', 'gorzod'])
    expect(warlordExceptions(apoka!)).toHaveLength(Object.keys(WARLORD_RULES).length)
    expect(pledgesAllowed(ffg!)).toBe(false)
    expect(pledgeExceptions(ffg!)).toEqual([])
    expect(pledgeExceptions(apoka!).map((p) => p.slug)).toEqual(['holy-crusade'])
  })

  it('marks exactly the rows where the formats differ', () => {
    const rows = compareFormats(rulesFormats())
    const differing = rows.filter((r) => r.differs).map((r) => r.key)
    expect(differing).toEqual([
      'pool',
      'bans',
      'errata',
      'pledges',
      'warlord-exceptions',
      'pledge-exceptions',
    ])
    const same = rows.find((r) => r.key === 'minimum')!
    expect(new Set(Object.values(same.values))).toEqual(
      new Set(['50 cards, signature squad included']),
    )
    const pledges = rows.find((r) => r.key === 'pledges')!
    expect(pledges.values.ffg).toBe('None: every pledge is an Apoka card')
    expect(pledges.values.apoka).toBe(pledges.values['anything-goes'])
  })
})

describe('rule cards against the seed data', () => {
  const cards =
    seed<{ slug: string; name: string; pack: string; isPledge: boolean }[]>('cards.json')
  const packs = new Map(
    seed<{ slug: string; name: string; cycle: string }[]>('packs.json').map((p) => [p.slug, p]),
  )
  const bySlug = new Map(cards.map((c) => [c.slug, c]))

  it('names and classifies every card with deck-building text', () => {
    for (const slug of [...Object.keys(WARLORD_RULES), ...Object.keys(PLEDGE_RULES)]) {
      const info = RULE_CARDS[slug]
      const card = bySlug.get(slug)
      expect(info, slug).toBeDefined()
      expect(card, slug).toBeDefined()
      const pack = packs.get(card!.pack)!
      expect(info!.name).toBe(card!.name)
      expect(info!.pack).toBe(pack.name)
      expect(info!.origin, slug).toBe(FFG_CYCLES.has(pack.cycle) ? 'ffg' : 'apoka')
    }
  })

  it('confirms every pledge is an Apoka card, so FFG has none', () => {
    const pledges = cards.filter((c) => c.isPledge)
    expect(pledges.length).toBeGreaterThan(0)
    expect(pledges.filter((c) => FFG_CYCLES.has(packs.get(c.pack)!.cycle))).toEqual([])
  })
})
