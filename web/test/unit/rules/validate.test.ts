import { describe, expect, it } from 'vitest'
import { createCardLookup, validateDeck, type IssueCode } from '../../../shared/rules'
import { baseCards, card, deck, filler, formats, lookupWith, warlord } from './fixtures'

const lookup = lookupWith()
const codes = (issues: { code: IssueCode }[]) => issues.map((issue) => issue.code)

describe('validateDeck: a legal deck', () => {
  it('passes with 8 signature + 42 filler', () => {
    const result = validateDeck(deck(), lookup, formats.apoka)
    expect(result.errors).toEqual([])
    expect(result.valid).toBe(true)
    expect(result.counts).toEqual({
      main: 42,
      signature: 8,
      pledge: 0,
      synapse: 0,
      total: 50,
      byType: { army: 46, event: 2, support: 2 },
    })
  })

  it('accepts explicit signature entries that match the squad', () => {
    const result = validateDeck(
      deck({
        cards: [
          ...filler(),
          { slug: 'sm-squad-unit', quantity: 4 },
          { slug: 'sm-squad-event', quantity: 2 },
        ],
      }),
      lookup,
      formats.apoka,
    )
    expect(result.valid).toBe(true)
    expect(result.counts.total).toBe(50)
  })
})

describe('validateDeck: deck-level rules', () => {
  it('limits the name to 27 characters (decision 20)', () => {
    expect(validateDeck(deck({ name: 'x'.repeat(27) }), lookup, formats.apoka).valid).toBe(true)
    const result = validateDeck(deck({ name: 'x'.repeat(28) }), lookup, formats.apoka)
    expect(codes(result.errors)).toEqual(['deck.name.too_long'])
    expect(codes(validateDeck(deck({ name: '  ' }), lookup, formats.apoka).errors)).toEqual([
      'deck.name.empty',
    ])
  })

  it('requires a real warlord', () => {
    expect(codes(validateDeck(deck({ warlord: '' }), lookup, formats.apoka).errors)).toContain(
      'warlord.missing',
    )
    expect(codes(validateDeck(deck({ warlord: 'nope' }), lookup, formats.apoka).errors)).toContain(
      'warlord.not_found',
    )
    expect(
      codes(validateDeck(deck({ warlord: 'sm-unit-1' }), lookup, formats.apoka).errors),
    ).toContain('warlord.not_a_warlord')
  })

  it('enforces the minimum size with the squad size from data (decision 2)', () => {
    const result = validateDeck(deck({ cards: filler('sm-unit-', 13) }), lookup, formats.apoka)
    expect(codes(result.errors)).toEqual(['deck.too_few_cards'])
    expect(result.counts.total).toBe(47)

    const bigSquad = warlord('big-squad', 'space-marines', [{ slug: 'sm-squad-unit', quantity: 9 }])
    const bigLookup = createCardLookup([...baseCards, bigSquad])
    const bigDeck = deck({ warlord: 'big-squad', cards: filler('sm-unit-', 14).slice(0, 14) })
    const big = validateDeck(bigDeck, bigLookup, formats.apoka)
    expect(big.counts.signature).toBe(9)
    expect(big.counts.total).toBe(51)
  })

  it('rejects an ally the warlord may not choose, or its own faction', () => {
    expect(
      codes(validateDeck(deck({ allyFaction: 'chaos' }), lookup, formats.apoka).errors),
    ).toEqual(['ally.not_allowed'])
    expect(
      codes(validateDeck(deck({ allyFaction: 'space-marines' }), lookup, formats.apoka).errors),
    ).toEqual(['ally.same_as_main'])
    expect(validateDeck(deck({ allyFaction: 'tau' }), lookup, formats.apoka).valid).toBe(true)
  })
})

describe('validateDeck: copies (decision 1)', () => {
  it('sums copies of the same title across entries', () => {
    const result = validateDeck(
      deck({ cards: [...filler(), { slug: 'sm-unit-1', quantity: 3 }] }),
      lookup,
      formats.apoka,
    )
    expect(result.errors).toEqual([
      expect.objectContaining({ code: 'card.too_many_copies', card: 'sm-unit-1' }),
    ])
  })

  it('rejects a single entry above the limit and bad quantities', () => {
    const cards = filler()
    cards[0] = { slug: 'sm-unit-1', quantity: 4 }
    expect(codes(validateDeck(deck({ cards }), lookup, formats.apoka).errors)).toEqual([
      'card.too_many_copies',
    ])
    cards[0] = { slug: 'sm-unit-1', quantity: 1.5 }
    expect(codes(validateDeck(deck({ cards }), lookup, formats.apoka).errors)).toContain(
      'card.invalid_quantity',
    )
  })

  it('exempts the signature squad but checks explicit squad quantities', () => {
    const result = validateDeck(
      deck({ cards: [...filler(), { slug: 'sm-squad-unit', quantity: 3 }] }),
      lookup,
      formats.apoka,
    )
    expect(codes(result.errors)).toEqual(['signature.wrong_quantity'])
  })

  it('rejects another warlord’s signature card', () => {
    const other = card('other-sig', { loyalty: 'signature' })
    const result = validateDeck(
      deck({ cards: [...filler(), { slug: 'other-sig', quantity: 1 }] }),
      lookupWith(other),
      formats.apoka,
    )
    expect(codes(result.errors)).toEqual(['card.signature'])
  })

  it('reports unknown cards', () => {
    const result = validateDeck(
      deck({ cards: [...filler(), { slug: 'ghost', quantity: 1 }] }),
      lookup,
      formats.apoka,
    )
    expect(result.errors).toEqual([
      expect.objectContaining({ code: 'card.not_found', card: 'ghost' }),
    ])
  })
})

describe('validateDeck: pledge slot (decisions 3, 4, 5)', () => {
  it('accepts one pledge in its slot, outside the minimum by default', () => {
    const cards = filler()
    cards[0] = { slug: 'sm-unit-1', quantity: 2 }
    const result = validateDeck(deck({ pledge: 'sm-pledge', cards }), lookup, formats.apoka)
    expect(codes(result.errors)).toEqual(['deck.too_few_cards'])
    expect(result.counts).toMatchObject({ main: 41, pledge: 1, total: 49 })
  })

  it('counts the pledge when the format says so', () => {
    const cards = filler()
    cards[0] = { slug: 'sm-unit-1', quantity: 2 }
    const format = { ...formats.apoka, pledgeCountsTowardsMinimum: true }
    const result = validateDeck(deck({ pledge: 'sm-pledge', cards }), lookup, format)
    expect(result.valid).toBe(true)
    expect(result.counts.total).toBe(50)
  })

  it('rejects pledges in the main deck and non-pledges in the slot', () => {
    expect(
      codes(
        validateDeck(
          deck({ cards: [...filler(), { slug: 'sm-pledge', quantity: 1 }] }),
          lookup,
          formats.apoka,
        ).errors,
      ),
    ).toEqual(['pledge.in_main_deck'])
    expect(
      codes(validateDeck(deck({ pledge: 'sm-unit-1' }), lookup, formats.apoka).errors),
    ).toEqual(['pledge.not_a_pledge'])
  })

  it('applies faction rules to the pledge', () => {
    const result = validateDeck(deck({ pledge: 'tyranid-pledge' }), lookup, formats.apoka)
    expect(result.errors).toEqual([
      expect.objectContaining({ code: 'card.faction_not_allowed', card: 'tyranid-pledge' }),
    ])
  })
})

describe('validateDeck: synapse slot', () => {
  const nid = warlord('nid-warlord', 'tyranids', [{ slug: 'nid-sig', quantity: 8 }])
  const nidCards = [
    nid,
    card('nid-sig', { faction: 'tyranids', loyalty: 'signature', deckLimit: 8 }),
    card('nid-synapse', { faction: 'tyranids', loyalty: 'loyal', type: 'synapse', deckLimit: 1 }),
    ...Array.from({ length: 14 }, (_, i) => card(`nid-unit-${i + 1}`, { faction: 'tyranids' })),
  ]
  const nidLookup = lookupWith(...nidCards)
  const nidDeck = deck({ warlord: 'nid-warlord', cards: filler('nid-unit-') })

  it('requires exactly one synapse, outside the count', () => {
    expect(codes(validateDeck(nidDeck, nidLookup, formats.apoka).errors)).toEqual([
      'synapse.missing',
    ])
    const result = validateDeck({ ...nidDeck, synapse: 'nid-synapse' }, nidLookup, formats.apoka)
    expect(result.valid).toBe(true)
    expect(result.counts).toMatchObject({ synapse: 1, total: 50 })
  })

  it('rejects synapses in the main deck or in other factions', () => {
    const inMain = {
      ...nidDeck,
      synapse: 'nid-synapse',
      cards: [...nidDeck.cards, { slug: 'nid-synapse', quantity: 1 }],
    }
    expect(codes(validateDeck(inMain, nidLookup, formats.apoka).errors)).toEqual([
      'synapse.in_main_deck',
    ])
    expect(
      codes(validateDeck(deck({ synapse: 'nid-synapse' }), nidLookup, formats.apoka).errors),
    ).toEqual(['synapse.not_allowed'])
    expect(
      codes(validateDeck({ ...nidDeck, synapse: 'nid-unit-1' }, nidLookup, formats.apoka).errors),
    ).toEqual(['synapse.not_a_synapse'])
  })
})

describe('validateDeck: formats', () => {
  it('reports bans as warnings in Apoka only', () => {
    const cards = filler()
    cards[0] = { slug: 'banned-sm-event', quantity: 3 }
    const apoka = validateDeck(deck({ cards }), lookup, formats.apoka)
    expect(apoka.valid).toBe(true)
    expect(codes(apoka.warnings)).toEqual(['card.banned'])
    expect(validateDeck(deck({ cards }), lookup, formats['anything-goes']).warnings).toEqual([])
  })

  it('rejects Apoka cards and warlords in FFG', () => {
    const cards = filler()
    cards[0] = { slug: 'apoka-sm-unit', quantity: 3 }
    expect(codes(validateDeck(deck({ cards }), lookup, formats.ffg).errors)).toEqual([
      'card.not_in_format',
    ])
    const apokaWarlord = warlord('apoka-warlord', 'space-marines', [], { pack: 'last-stand' })
    const result = validateDeck(
      deck({ warlord: 'apoka-warlord', cards: [...filler(), ...filler('sm-unit-', 3)] }),
      lookupWith(apokaWarlord),
      formats.ffg,
    )
    expect(codes(result.errors)).toContain('card.not_in_format')
  })
})
