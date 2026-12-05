import { z } from 'zod'
import { PACK_KINDS } from '../domain'
import { CycleRef, Slug } from './common'
import { CardSummary } from './cards'
import { PlanetSummary } from './planets'
import { defineContract } from './contract'
import { component } from './registry'

export const PackKind = component(
  'PackKind',
  z.enum(PACK_KINDS),
  'What the pack is as a product: the Core Set, a deluxe expansion, or a war pack in a cycle.',
)

export const Pack = component(
  'Pack',
  z.object({
    slug: z.string(),
    name: z.string(),
    kind: PackKind,
    releaseOrder: z.number().int(),
    official: z.boolean().describe('Published by Fantasy Flight Games'),
    cycle: CycleRef,
    cardCount: z.number().int().describe('Distinct cards in the pack'),
    copyCount: z
      .number()
      .int()
      .describe('Cards in the box, counting every copy (planets not included)'),
    planetCount: z.number().int().describe('Planet cards known to come in the pack'),
  }),
)

export const PackCard = component(
  'PackCard',
  z.object({
    quantity: z
      .number()
      .int()
      .nullable()
      .describe('Copies in one box; null where the source data does not say'),
    card: CardSummary,
  }),
)

export const PackDetail = component(
  'PackDetail',
  Pack.extend({
    cards: z.array(PackCard).describe('In the pack’s printed order where known, else by name'),
    planets: z.array(PlanetSummary),
    siblings: z
      .array(z.object({ slug: z.string(), name: z.string(), kind: PackKind }))
      .describe('Every pack in the same cycle, this one included, in release order'),
  }),
)

export const Cycle = component(
  'Cycle',
  z.object({
    slug: z.string(),
    name: z.string(),
    releaseOrder: z.number().int(),
    official: z.boolean().describe('Published by Fantasy Flight Games'),
    source: z
      .string()
      .nullable()
      .describe('Who published an unofficial cycle, e.g. `Apoka`; null for official cycles'),
    packs: z.array(
      z.object({
        slug: z.string(),
        name: z.string(),
        releaseOrder: z.number().int(),
        kind: PackKind,
      }),
    ),
  }),
)

export const FormatRules = component(
  'FormatRules',
  z.object({
    allowedPacks: z
      .array(z.string())
      .nullable()
      .describe('Slugs of the packs whose cards are legal; null means every pack'),
    banMode: z
      .enum(['warn', 'error', 'ignore'])
      .describe('`warn`: banned cards may stay in a deck but cannot be played (Apoka)'),
    errata: z.enum(['none', 'latest', 'optional']).describe('Which card text applies in play'),
    minimumDeckSize: z.number().int(),
    maxCopies: z.number().int(),
    deckNameMax: z.number().int(),
    pledgeCountsTowardsMinimum: z.boolean(),
  }),
  'The deck-construction settings of a format (from the shared rules engine).',
)

export const FormatSummary = component(
  'FormatSummary',
  z.object({
    slug: z.string(),
    name: z.string(),
    description: z.string().nullable(),
    bannedCount: z.number().int(),
    isDefault: z.boolean().describe('The format new decks use unless told otherwise'),
    pledgeCount: z
      .number()
      .int()
      .describe('Pledge cards in the format’s card pool (0 when the format has no pledges)'),
    rules: FormatRules,
  }),
)

export const FormatDetail = component(
  'FormatDetail',
  FormatSummary.extend({
    banned: z.array(
      z.object({
        category: z.string().nullable().describe('Grouping on the ban list page'),
        card: CardSummary,
      }),
    ),
  }),
)

export const listPacks = defineContract({
  method: 'GET',
  path: '/api/v1/packs',
  operationId: 'listPacks',
  summary: 'List packs',
  description: 'Every pack, in release order.',
  tags: ['Catalogue'],
  response: component('PackList', z.object({ items: z.array(Pack) })),
})

export const getPack = defineContract({
  method: 'GET',
  path: '/api/v1/packs/{slug}',
  operationId: 'getPack',
  summary: 'Get a pack and its contents',
  description:
    'The pack with every card in it (and how many copies come in one box) and its planets.',
  tags: ['Catalogue'],
  params: z.object({ slug: Slug }),
  response: PackDetail,
  problems: [404],
})

export const listCycles = defineContract({
  method: 'GET',
  path: '/api/v1/cycles',
  operationId: 'listCycles',
  summary: 'List cycles',
  description:
    'Every cycle with its packs, in release order. `official` marks Fantasy Flight Games cycles; `source` names the publisher of the others.',
  tags: ['Catalogue'],
  response: component('CycleList', z.object({ items: z.array(Cycle) })),
})

export const listFormats = defineContract({
  method: 'GET',
  path: '/api/v1/formats',
  operationId: 'listFormats',
  summary: 'List formats',
  tags: ['Catalogue'],
  response: component('FormatList', z.object({ items: z.array(FormatSummary) })),
})

export const getFormat = defineContract({
  method: 'GET',
  path: '/api/v1/formats/{slug}',
  operationId: 'getFormat',
  summary: 'Get a format and its ban list',
  tags: ['Catalogue'],
  params: z.object({ slug: Slug }),
  response: FormatDetail,
  problems: [404],
})
