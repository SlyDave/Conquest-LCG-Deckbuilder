import type { Deck } from '../../shared/api/decks'
import type { BuilderCard } from '../../app/utils/deck-rules'
import { summary } from './fixtures'

export function warlordCard(overrides: Partial<BuilderCard> = {}): BuilderCard {
  return {
    ...summary({
      slug: 'captain-cato-sicarius',
      name: 'Captain Cato Sicarius',
      type: 'warlord',
      loyalty: 'signature',
      deckLimit: 1,
      images: { bloodied: true, errataApoka: false },
    }),
    squad: [{ slug: 'sicariuss-chosen', quantity: 4 }],
    ...overrides,
  }
}

export const squadCard = () =>
  summary({
    slug: 'sicariuss-chosen',
    name: 'Sicarius’s Chosen',
    loyalty: 'signature',
    deckLimit: 4,
  })

export function sampleDeck(overrides: Partial<Deck> = {}): Deck {
  const w = warlordCard()
  return {
    key: 'abcDEF123456',
    name: 'Ultramar Vanguard',
    description: 'Fast **Soldiers**.\n\n<script>alert(1)</script> [bad](javascript:alert(1))',
    owner: { username: 'vex', displayName: 'Inquisitor Vex' },
    isOwner: false,
    visibility: 'published',
    publishedAt: '2026-11-30T12:00:00.000Z',
    createdAt: '2026-11-29T12:00:00.000Z',
    updatedAt: '2026-11-30T12:00:00.000Z',
    format: { slug: 'apoka', name: 'Apoka' },
    warlord: { ...w, squad: undefined } as Deck['warlord'],
    allyFaction: 'astra-militarum',
    pledge: summary({
      slug: 'anvil-strike-force',
      name: 'Anvil Strike Force',
      type: 'support',
      isPledge: true,
      deckLimit: 1,
    }),
    synapse: null,
    signatureSquad: [{ quantity: 4, card: squadCard() }],
    cards: [
      {
        quantity: 3,
        card: summary({ slug: 'tenth-company-scout', name: '10th Company Scout', cost: 1 }),
      },
      {
        quantity: 2,
        card: summary({ slug: 'fall-back', name: 'Fall Back!', type: 'event', cost: 0 }),
      },
    ],
    tags: ['competitive'],
    likes: { count: 3, likedByMe: false },
    commentCount: 0,
    copiedFrom: null,
    validation: {
      valid: true,
      errors: [],
      warnings: [],
      counts: {
        main: 46,
        signature: 4,
        pledge: 1,
        synapse: 0,
        total: 50,
        byType: { army: 30, event: 20 },
      },
    },
    ...overrides,
  }
}
