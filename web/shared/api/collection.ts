import { z } from 'zod'
import { COLLECTION_MAX_COPIES } from '../domain'
import { Slug } from './common'
import { defineContract } from './contract'
import { component } from './registry'

export const OwnedPack = component(
  'OwnedPack',
  z.object({
    slug: Slug.describe('The pack’s slug'),
    quantity: z
      .number()
      .int()
      .min(1)
      .max(COLLECTION_MAX_COPIES)
      .describe(`How many copies you own (1 to ${COLLECTION_MAX_COPIES})`),
  }),
)
export type OwnedPack = z.infer<typeof OwnedPack>

export const Collection = component(
  'Collection',
  z.object({
    packs: z.array(OwnedPack).describe('The packs you own, in release order'),
  }),
  'The packs a user owns. A pack that is not listed is not owned.',
)
export type Collection = z.infer<typeof Collection>

export const UpdateCollectionBody = component(
  'UpdateCollectionBody',
  z.object({
    packs: z
      .array(OwnedPack)
      .max(500)
      .refine((packs) => new Set(packs.map((p) => p.slug)).size === packs.length, {
        message: 'List each pack once',
      }),
  }),
  'The whole collection: it replaces what was saved before. Send an empty list to clear it.',
)

export const getMyCollection = defineContract({
  method: 'GET',
  path: '/api/v1/me/collection',
  operationId: 'getMyCollection',
  summary: 'Get your collection',
  description: 'The packs you have marked as owned, with how many copies of each.',
  tags: ['Users'],
  auth: 'user',
  response: Collection,
  problems: [401],
})

export const updateMyCollection = defineContract({
  method: 'PUT',
  path: '/api/v1/me/collection',
  operationId: 'updateMyCollection',
  summary: 'Replace your collection',
  description:
    'Saves the packs you own. The list replaces the saved collection, so send every owned pack.',
  tags: ['Users'],
  auth: 'user',
  body: UpdateCollectionBody,
  response: Collection,
  problems: [401],
})
