import { z } from 'zod'
import { CycleRef, PackRef, Slug, multiValue } from './common'
import { Clarification, Faq } from './cards'
import { defineContract } from './contract'
import { component } from './registry'

export const PlanetSummary = component(
  'PlanetSummary',
  z.object({
    id: z.uuid(),
    slug: z.string(),
    name: z.string(),
    sector: z.string().nullable(),
    icons: z.object({
      material: z.boolean(),
      technology: z.boolean(),
      strongpoint: z.boolean(),
    }),
    resources: z.number().int(),
    cards: z.number().int(),
    cycle: CycleRef,
    pack: PackRef.nullable(),
  }),
)
export type PlanetSummary = z.infer<typeof PlanetSummary>

export const PlanetDetail = component(
  'PlanetDetail',
  PlanetSummary.extend({
    text: z.string().nullable(),
    commitText: z.string().nullable(),
    legacyCode: z.string().nullable(),
    faqs: z.array(Faq),
    clarifications: z.array(Clarification),
  }),
)
export type PlanetDetail = z.infer<typeof PlanetDetail>

export const PlanetList = component('PlanetList', z.object({ items: z.array(PlanetSummary) }))

export const listPlanets = defineContract({
  method: 'GET',
  path: '/api/v1/planets',
  operationId: 'listPlanets',
  summary: 'List planets',
  description: 'Every planet, in cycle release order then by name.',
  tags: ['Planets'],
  query: z.object({ cycle: multiValue(Slug).describe('Only planets from these cycles') }),
  response: PlanetList,
})

export const getPlanet = defineContract({
  method: 'GET',
  path: '/api/v1/planets/{slug}',
  operationId: 'getPlanet',
  summary: 'Get a planet',
  tags: ['Planets'],
  params: z.object({ slug: z.string().min(1).max(200).describe('Planet slug or legacy code') }),
  response: PlanetDetail,
  problems: [404],
})
