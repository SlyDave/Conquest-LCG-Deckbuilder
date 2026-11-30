import { z } from 'zod'
import { CycleRef, Slug } from './common'
import { CardSummary } from './cards'
import { defineContract } from './contract'
import { component } from './registry'

export const Pack = component(
  'Pack',
  z.object({
    slug: z.string(),
    name: z.string(),
    releaseOrder: z.number().int(),
    official: z.boolean().describe('Published by Fantasy Flight Games'),
    cycle: CycleRef,
    cardCount: z.number().int().describe('Distinct cards in the pack'),
  }),
)

export const Cycle = component(
  'Cycle',
  z.object({
    slug: z.string(),
    name: z.string(),
    releaseOrder: z.number().int(),
    packs: z.array(
      z.object({ slug: z.string(), name: z.string(), releaseOrder: z.number().int() }),
    ),
  }),
)

export const FormatSummary = component(
  'FormatSummary',
  z.object({
    slug: z.string(),
    name: z.string(),
    description: z.string().nullable(),
    bannedCount: z.number().int(),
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

export const listCycles = defineContract({
  method: 'GET',
  path: '/api/v1/cycles',
  operationId: 'listCycles',
  summary: 'List cycles',
  description: 'Every cycle with its packs, in release order.',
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
