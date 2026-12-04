import { z } from 'zod'
import { CardType, Faction } from './common'
import { defineContract } from './contract'
import { component } from './registry'

export const RULING_KINDS = ['card', 'planet'] as const

export const RulingsIndexEntry = component(
  'RulingsIndexEntry',
  z.object({
    kind: z.enum(RULING_KINDS),
    slug: z.string(),
    name: z.string(),
    faction: Faction.nullable().describe('The card’s faction; null for planets'),
    type: CardType.nullable().describe('The card’s type; null for planets'),
    faqCount: z.number().int().describe('Official FAQ entries filed under it'),
    clarificationCount: z.number().int().describe('Clarifications filed under it'),
  }),
  'A card or planet with rulings of its own.',
)
export type RulingsIndexEntry = z.infer<typeof RulingsIndexEntry>

export const RulingsIndex = component(
  'RulingsIndex',
  z.object({
    items: z.array(RulingsIndexEntry),
    totals: z.object({
      faqs: z.number().int(),
      clarifications: z.number().int(),
    }),
  }),
)
export type RulingsIndex = z.infer<typeof RulingsIndex>

export const listRulings = defineContract({
  method: 'GET',
  path: '/api/v1/rulings',
  operationId: 'listRulings',
  summary: 'List cards and planets with rulings',
  description:
    'Every card and planet that has FAQ entries or clarifications, by name, with how many of each. The entries themselves are on the card’s or planet’s own endpoint.',
  tags: ['Cards'],
  query: z.object({
    kind: z.enum(RULING_KINDS).optional().describe('Only cards, or only planets'),
  }),
  response: RulingsIndex,
})
