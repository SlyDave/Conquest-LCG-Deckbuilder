import {
  buildFormats,
  createCardLookup,
  type DeckInput,
  type Faction,
  type RulesCard,
} from '../../../shared/rules'

/** Builds a small hand-made card with sensible defaults. */
export function card(slug: string, overrides: Partial<RulesCard> = {}): RulesCard {
  return {
    slug,
    name: slug
      .split('-')
      .map((word) => word[0]!.toUpperCase() + word.slice(1))
      .join(' '),
    faction: 'space-marines',
    loyalty: 'common',
    type: 'army',
    isPledge: false,
    traits: [],
    pack: 'core-set',
    deckLimit: 3,
    ...overrides,
  }
}

export function warlord(
  slug: string,
  faction: Faction,
  squad: { slug: string; quantity: number }[] = [],
  overrides: Partial<RulesCard> = {},
): RulesCard {
  return card(slug, {
    faction,
    loyalty: 'signature',
    type: 'warlord',
    warlord: { signatureSquad: squad },
    ...overrides,
  })
}

export const formats = buildFormats({
  banList: ['banned-sm-event'],
  packs: [
    { slug: 'core-set', cycle: 'core-set' },
    { slug: 'deadly-salvage', cycle: 'planetfall-cycle' },
    { slug: 'last-stand', cycle: 'bloodied-path-cycle' },
  ],
})

/** A Space Marines warlord whose 8-card squad is spread over three titles. */
export const smWarlord = warlord('sm-warlord', 'space-marines', [
  { slug: 'sm-squad-unit', quantity: 4 },
  { slug: 'sm-squad-event', quantity: 2 },
  { slug: 'sm-squad-support', quantity: 2 },
])

export const baseCards: RulesCard[] = [
  smWarlord,
  card('sm-squad-unit', { loyalty: 'signature', deckLimit: 4 }),
  card('sm-squad-event', { loyalty: 'signature', type: 'event', deckLimit: 2 }),
  card('sm-squad-support', { loyalty: 'signature', type: 'support', deckLimit: 2 }),
  // 14 common SM army units: 42 filler cards at 3 copies each.
  ...Array.from({ length: 14 }, (_, i) => card(`sm-unit-${i + 1}`)),
  card('banned-sm-event', { type: 'event' }),
  card('sm-loyal', { loyalty: 'loyal' }),
  card('apoka-sm-unit', { pack: 'last-stand' }),
  card('am-common', { faction: 'astra-militarum' }),
  card('am-loyal', { faction: 'astra-militarum', loyalty: 'loyal' }),
  card('tau-common', { faction: 'tau' }),
  card('chaos-common', { faction: 'chaos' }),
  card('neutral-unit', { faction: 'neutral' }),
  card('neutral-event', { faction: 'neutral', type: 'event' }),
  card('guardsman', { faction: 'astra-militarum', type: 'token', deckLimit: 10 }),
  card('sm-pledge', {
    loyalty: 'loyal',
    type: 'support',
    isPledge: true,
    deckLimit: 1,
    traits: ['Pledge'],
  }),
  card('am-pledge', {
    faction: 'astra-militarum',
    type: 'support',
    isPledge: true,
    deckLimit: 1,
    traits: ['Pledge'],
  }),
  card('tyranid-pledge', {
    faction: 'tyranids',
    type: 'support',
    isPledge: true,
    deckLimit: 1,
    traits: ['Pledge'],
  }),
]

export function lookupWith(...extra: RulesCard[]) {
  return createCardLookup([...baseCards, ...extra])
}

export function filler(prefix = 'sm-unit-', titles = 14, copies = 3) {
  return Array.from({ length: titles }, (_, i) => ({ slug: `${prefix}${i + 1}`, quantity: copies }))
}

export function deck(overrides: Partial<DeckInput> = {}): DeckInput {
  return {
    name: 'Test deck',
    warlord: smWarlord.slug,
    allyFaction: null,
    pledge: null,
    synapse: null,
    format: 'apoka',
    cards: filler(),
    ...overrides,
  }
}
