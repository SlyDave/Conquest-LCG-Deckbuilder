/**
 * Integration tests against the real seed card data.
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { parseBanList } from '../../../server/db/seed/files'
import { describe, expect, it } from 'vitest'
import {
  buildFormats,
  canInclude,
  createCardLookup,
  signatureSquadSize,
  validateDeck,
  type DeckCardEntry,
  type DeckInput,
  type Faction,
  type Format,
  type RulesCard,
} from '../../../shared/rules'

const dataDir = resolve(import.meta.dirname, '../../../data')
const readJson = <T>(file: string): T => JSON.parse(readFileSync(resolve(dataDir, file), 'utf8'))

const cards = readJson<RulesCard[]>('seed/cards.json')
const packs = readJson<{ slug: string; cycle: string }[]>('seed/packs.json')
const banList = parseBanList(readFileSync(resolve(dataDir, 'banlist.md'), 'utf8')).slugs
const formats = buildFormats({ banList, packs })
const lookup = createCardLookup(cards)
const bySlug = (slug: string) => {
  const found = lookup.getBySlug(slug)
  if (!found) throw new Error(`No card ${slug}`)
  return found
}
const warlords = cards.filter((c) => c.type === 'warlord')
const codesOf = (issues: { code: string }[]) => issues.map((issue) => issue.code)

interface FillerOptions {
  allyFaction?: Faction | null
  format?: Format
  pledge?: RulesCard | null
  count?: number
  exclude?: string
}

/** Picks legal non-banned main-deck cards, in slug order, until `count` cards are reached. */
function legalFiller(warlord: RulesCard, options: FillerOptions = {}): DeckCardEntry[] {
  const format = options.format ?? formats.apoka
  let remaining = options.count ?? 42
  const entries: DeckCardEntry[] = []
  for (const candidate of cards) {
    if (remaining === 0) break
    if (
      candidate.isPledge ||
      candidate.type === 'synapse' ||
      candidate.slug === options.exclude ||
      format.banList.has(candidate.slug)
    ) {
      continue
    }
    const result = canInclude(candidate, {
      warlord,
      allyFaction: options.allyFaction ?? null,
      format,
      pledge: options.pledge ?? null,
    })
    if (!result.ok) continue
    const quantity = Math.min(result.maxCopies, remaining)
    entries.push({ slug: candidate.slug, quantity })
    remaining -= quantity
  }
  if (remaining > 0) throw new Error(`Not enough filler for ${warlord.slug}`)
  return entries
}

function firstSynapse(warlord: RulesCard, format = formats.apoka): string | null {
  if (warlord.faction !== 'tyranids') return null
  return cards.find(
    (c) => c.type === 'synapse' && canInclude(c, { warlord, allyFaction: null, format }).ok,
  )!.slug
}

function deckFor(warlordSlug: string, overrides: Partial<DeckInput> = {}): DeckInput {
  const warlord = bySlug(warlordSlug)
  return {
    name: 'Integration deck',
    warlord: warlordSlug,
    allyFaction: null,
    pledge: null,
    synapse: firstSynapse(warlord),
    format: 'apoka',
    cards: legalFiller(warlord, { allyFaction: overrides.allyFaction ?? null }),
    ...overrides,
  }
}

/** A legal 42-card filler plus `quantity` copies of `slug` (excluded from the filler). */
function deckWith(
  warlordSlug: string,
  slug: string,
  quantity: number,
  overrides: Partial<DeckInput> = {},
): DeckInput {
  const cardsList = legalFiller(bySlug(warlordSlug), {
    allyFaction: overrides.allyFaction ?? null,
    count: Math.max(0, 42 - quantity),
    exclude: slug,
  })
  return deckFor(warlordSlug, { ...overrides, cards: [...cardsList, { slug, quantity }] })
}

/** A common/loyal non-signature card matching the predicate. */
function find(predicate: (c: RulesCard) => boolean): RulesCard {
  const found = cards.find(
    (c) => c.loyalty !== 'signature' && !c.isPledge && c.type !== 'token' && predicate(c),
  )
  if (!found) throw new Error('No matching card in the seed data')
  return found
}

describe('real data: the seed', () => {
  it('parses the ban list and splits FFG from Apoka packs', () => {
    expect(banList).toHaveLength(15)
    expect(formats.ffg.allowedPacks!.has('core-set')).toBe(true)
    expect(formats.ffg.allowedPacks!.has('last-stand')).toBe(false)
  })

  it('has 55 warlords, each with an 8-card squad', () => {
    expect(warlords).toHaveLength(55)
    for (const warlord of warlords) expect(signatureSquadSize(warlord), warlord.slug).toBe(8)
  })
})

describe('real data: every warlord', () => {
  it.each(warlords.map((w) => [w.slug]))('%s: squad + 42 legal cards validates', (slug) => {
    const result = validateDeck(deckFor(slug), lookup, formats.apoka)
    expect(result.errors).toEqual([])
    expect(result.counts.total).toBe(50)
  })
})

describe('real data: warlord exceptions', () => {
  it('Commander Starblaze: Chaos ally rejected, Astra Militarum ally accepted', () => {
    const chaos = validateDeck(
      deckFor('commander-starblaze', { allyFaction: 'chaos' }),
      lookup,
      formats.apoka,
    )
    expect(codesOf(chaos.errors)).toEqual(['ally.not_allowed'])
    const amCommon = find((c) => c.faction === 'astra-militarum' && c.loyalty === 'common')
    const am = validateDeck(
      deckWith('commander-starblaze', amCommon.slug, 3, { allyFaction: 'astra-militarum' }),
      lookup,
      formats.apoka,
    )
    expect(am.errors).toEqual([])
    const sm = validateDeck(
      deckWith('commander-starblaze', find((c) => c.faction === 'space-marines').slug, 1),
      lookup,
      formats.apoka,
    )
    expect(codesOf(sm.errors)).toEqual(['card.faction_not_allowed'])
  })

  it('Farseer Tadheris: Orks ally accepted, Tau ally rejected', () => {
    const orkCommon = find((c) => c.faction === 'orks' && c.loyalty === 'common')
    const orks = validateDeck(
      deckWith('farseer-tadheris', orkCommon.slug, 3, { allyFaction: 'orks' }),
      lookup,
      formats.apoka,
    )
    expect(orks.errors).toEqual([])
    const tau = validateDeck(
      deckFor('farseer-tadheris', { allyFaction: 'tau' }),
      lookup,
      formats.apoka,
    )
    expect(codesOf(tau.errors)).toEqual(['ally.not_allowed'])
  })

  describe('Gorzod', () => {
    const smArmy = (vehicle: boolean) =>
      find(
        (c) =>
          c.faction === 'space-marines' &&
          c.loyalty === 'common' &&
          c.type === 'army' &&
          c.traits.includes('Vehicle') === vehicle,
      )

    it('accepts a common Space Marines Vehicle army unit', () => {
      const result = validateDeck(deckWith('gorzod', smArmy(true).slug, 3), lookup, formats.apoka)
      expect(result.errors).toEqual([])
    })

    it('rejects a Space Marines non-vehicle unit', () => {
      const foot = smArmy(false)
      const result = validateDeck(deckWith('gorzod', foot.slug, 3), lookup, formats.apoka)
      expect(result.errors).toEqual([
        expect.objectContaining({ code: 'card.faction_not_allowed', card: foot.slug }),
      ])
    })

    it('rejects any ally', () => {
      for (const ally of ['chaos', 'astra-militarum', 'space-marines'] as const) {
        const result = validateDeck(deckFor('gorzod', { allyFaction: ally }), lookup, formats.apoka)
        expect(codesOf(result.errors)).toEqual(['ally.not_allowed'])
      }
    })
  })

  describe('Kariaq Dreadking', () => {
    it('rejects two copies of an event, even his own faction’s', () => {
      const deEvent = find((c) => c.faction === 'dark-eldar' && c.type === 'event')
      const result = validateDeck(
        deckWith('kariaq-dreadking', deEvent.slug, 2),
        lookup,
        formats.apoka,
      )
      expect(result.errors).toEqual([
        expect.objectContaining({ code: 'card.too_many_copies', card: deEvent.slug }),
      ])
    })

    it('rejects a Tyranid event', () => {
      const nidEvent = find((c) => c.faction === 'tyranids' && c.type === 'event')
      const result = validateDeck(
        deckWith('kariaq-dreadking', nidEvent.slug, 1),
        lookup,
        formats.apoka,
      )
      expect(result.errors).toEqual([
        expect.objectContaining({ code: 'card.faction_not_allowed', card: nidEvent.slug }),
      ])
    })

    it('accepts a loyal event from a non-allied wheel faction', () => {
      const loyalEvent = find(
        (c) => c.faction === 'space-marines' && c.type === 'event' && c.loyalty === 'loyal',
      )
      const result = validateDeck(
        deckWith('kariaq-dreadking', loyalEvent.slug, 1),
        lookup,
        formats.apoka,
      )
      expect(result.errors).toEqual([])
    })

    it('rejects a pledge', () => {
      const result = validateDeck(
        deckFor('kariaq-dreadking', { pledge: 'the-broken-sigil' }),
        lookup,
        formats.apoka,
      )
      expect(codesOf(result.errors)).toEqual(['pledge.not_allowed_for_warlord'])
    })
  })

  it('Holy Crusade: a non-Ecclesiarchy card is rejected', () => {
    const canoness = bySlug('canoness-vardina')
    const cardsList = legalFiller(canoness, { pledge: bySlug('holy-crusade') })
    const base = deckFor('canoness-vardina', { pledge: 'holy-crusade', cards: cardsList })
    expect(validateDeck(base, lookup, formats.apoka).errors).toEqual([])
    const other = find((c) => c.faction === 'astra-militarum' && !c.traits.includes('Ecclesiarchy'))
    const result = validateDeck(
      { ...base, cards: [...cardsList, { slug: other.slug, quantity: 1 }] },
      lookup,
      formats.apoka,
    )
    expect(result.errors).toEqual([
      expect.objectContaining({ code: 'card.required_trait_missing', card: other.slug }),
    ])
  })

  it('Yvraine: a Chaos Elite unit is rejected', () => {
    const elite = find(
      (c) =>
        c.faction === 'chaos' &&
        c.loyalty === 'common' &&
        c.type === 'army' &&
        c.traits.includes('Elite'),
    )
    const result = validateDeck(
      deckWith('yvraine', elite.slug, 3, { allyFaction: 'chaos' }),
      lookup,
      formats.apoka,
    )
    expect(result.errors).toEqual([
      expect.objectContaining({ code: 'card.forbidden_by_warlord', card: elite.slug }),
    ])
  })
})

describe('real data: faction rules', () => {
  it('Tyranids: a deck without a synapse is rejected', () => {
    const result = validateDeck(deckFor('the-swarmlord', { synapse: null }), lookup, formats.apoka)
    expect(codesOf(result.errors)).toEqual(['synapse.missing'])
  })

  it('Necrons: an Ork army unit is accepted, an Ork event rejected', () => {
    const orkUnit = find((c) => c.faction === 'orks' && c.loyalty === 'common' && c.type === 'army')
    const orkEvent = find(
      (c) => c.faction === 'orks' && c.loyalty === 'common' && c.type === 'event',
    )
    const unit = validateDeck(
      deckWith('anrakyr-the-traveller', orkUnit.slug, 3),
      lookup,
      formats.apoka,
    )
    expect(unit.errors).toEqual([])
    const event = validateDeck(
      deckWith('anrakyr-the-traveller', orkEvent.slug, 1),
      lookup,
      formats.apoka,
    )
    expect(event.errors).toEqual([
      expect.objectContaining({ code: 'card.faction_not_allowed', card: orkEvent.slug }),
    ])
  })
})

describe('real data: general rules', () => {
  it('rejects tokens', () => {
    const result = validateDeck(deckWith('old-zogwort', 'snotlings', 3), lookup, formats.apoka)
    expect(result.errors).toEqual([
      expect.objectContaining({ code: 'card.token', card: 'snotlings' }),
    ])
  })

  it('rejects 3 + 3 copies of the same card across entries', () => {
    const base = deckFor('captain-cato-sicarius')
    const first = base.cards[0]!
    expect(first.quantity).toBe(3)
    const result = validateDeck(
      { ...base, cards: [...base.cards, { slug: first.slug, quantity: 3 }] },
      lookup,
      formats.apoka,
    )
    expect(result.errors).toEqual([
      expect.objectContaining({ code: 'card.too_many_copies', card: first.slug }),
    ])
  })

  it('gives a warning, not an error, for a banned card in Apoka', () => {
    const result = validateDeck(deckWith('eldorath-starbane', 'doom', 3), lookup, formats.apoka)
    expect(result.valid).toBe(true)
    expect(result.warnings).toEqual([
      expect.objectContaining({ code: 'card.banned', card: 'doom' }),
    ])
  })

  it('rejects an Apoka card in the FFG format', () => {
    const straken = bySlug('colonel-straken')
    const legal = deckFor('colonel-straken', {
      format: 'ffg',
      cards: legalFiller(straken, { format: formats.ffg }),
    })
    expect(validateDeck(legal, lookup, formats.ffg).errors).toEqual([])

    const apokaCard = bySlug('23rd-mechanised-battalion')
    const deck = {
      ...legal,
      cards: [
        ...legalFiller(straken, { format: formats.ffg, count: 39 }),
        { slug: apokaCard.slug, quantity: 3 },
      ],
    }
    expect(validateDeck(deck, lookup, formats.apoka).errors).toEqual([])
    const result = validateDeck(deck, lookup, formats.ffg)
    expect(result.errors).toEqual([
      expect.objectContaining({ code: 'card.not_in_format', card: apokaCard.slug }),
    ])
  })

  it('rejects a pledge from the wrong faction (decision 5)', () => {
    const result = validateDeck(
      deckFor('captain-cato-sicarius', { pledge: 'hive-fleet-kraken' }),
      lookup,
      formats.apoka,
    )
    expect(result.errors).toEqual([
      expect.objectContaining({ code: 'card.faction_not_allowed', card: 'hive-fleet-kraken' }),
    ])
  })

  it('accepts an own-faction pledge outside the 50', () => {
    const result = validateDeck(
      deckFor('captain-cato-sicarius', { pledge: 'gladius-strike-force' }),
      lookup,
      formats.apoka,
    )
    expect(result.errors).toEqual([])
    expect(result.counts).toMatchObject({ pledge: 1, total: 50 })
  })
})
