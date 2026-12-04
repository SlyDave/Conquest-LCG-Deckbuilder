import { z } from 'zod'
import { defineContract } from './contract'
import { component } from './registry'

/**
 * The old site's deck API, kept byte-compatible for the Tabletop Simulator add-on and the
 * "iridial" client. Do not change these shapes: those clients cannot be updated.
 */

const DeckKey = z.object({
  key: z.string().describe('The deck’s public key'),
})

export const LegacyTtsDeck = component(
  'LegacyTtsDeck',
  z.object({
    message: z.literal('DECK FOUND'),
    deck_content: z.array(z.string()).describe('Card names, one per row'),
    front: z.array(z.string()),
    back: z.array(z.string()),
    card_id: z.array(z.number().int()),
    deck_id: z.array(z.union([z.string(), z.number().int()])),
    height: z.array(z.number().int()),
    width: z.array(z.number().int()),
    amount: z.array(z.number().int()),
    desc: z.array(z.union([z.string(), z.record(z.string(), z.unknown())])),
    hidden: z.array(z.boolean()),
    unique: z.array(z.boolean()),
    set_aside: z.array(z.boolean()),
    horizontal: z.array(z.boolean()),
  }),
  'Parallel arrays: index i of every array describes the same card row.',
)

export const LegacyDeckNotFound = component(
  'LegacyDeckNotFound',
  z.object({ message: z.literal('DECK NOT FOUND'), deck_content: z.literal('') }),
)

export const LegacyIridialDeck = component(
  'LegacyIridialDeck',
  z.object({
    message: z.literal('DECK FOUND'),
    deck_content: z.string().describe('The deck in the old site’s plain-text format'),
  }),
)

export const ttsWelcome = defineContract({
  method: 'GET',
  path: '/api/tts/',
  operationId: 'legacyTtsWelcome',
  summary: 'Tabletop Simulator: connection check',
  tags: ['Legacy'],
  response: z.object({ message: z.literal('You have reached the deckbuilder!') }),
})

export const ttsDeck = defineContract({
  method: 'GET',
  path: '/api/tts/{key}/',
  operationId: 'legacyTtsDeck',
  summary: 'Tabletop Simulator: get a deck',
  description:
    'Always 200. A missing deck is `{"message": "DECK NOT FOUND", "deck_content": ""}`. The trailing slash is optional.',
  tags: ['Legacy'],
  params: DeckKey,
  response: z.union([LegacyTtsDeck, LegacyDeckNotFound]),
})

export const iridialDeck = defineContract({
  method: 'GET',
  path: '/api/iridial/{key}/',
  operationId: 'legacyIridialDeck',
  summary: 'Iridial: get a deck as text',
  description:
    'Always 200. A missing deck is `{"message": "DECK NOT FOUND", "deck_content": ""}`. The trailing slash is optional.',
  tags: ['Legacy'],
  params: DeckKey,
  response: z.union([LegacyIridialDeck, LegacyDeckNotFound]),
})
