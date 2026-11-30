import { z } from 'zod'
import { DECK_TAGS, DECK_VISIBILITY } from '../domain'
import { DEFAULT_FORMAT, FORMAT_SLUGS } from '../rules/formats'
import { CardSearchQuery, CardSummary } from './cards'
import {
  CardType,
  Faction,
  Slug,
  Timestamp,
  multiValue,
  paginated,
  pagination,
  queryBoolean,
} from './common'
import { defineContract } from './contract'
import { component } from './registry'

/** Decision 20: deck names are at most 27 characters (also a CHECK constraint in the database). */
export const DECK_NAME_MAX = 27
export const DECK_DESCRIPTION_MAX = 20_000

export const DeckTag = component('DeckTag', z.enum(DECK_TAGS))
export const DeckVisibility = component('DeckVisibility', z.enum(DECK_VISIBILITY))
export const FormatSlug = component('FormatSlug', z.enum(FORMAT_SLUGS))

/** Short, URL-safe, random deck key (12 base62 characters; the old site used 16). */
export const DeckKey = z
  .string()
  .min(4)
  .max(64)
  .regex(/^[A-Za-z0-9_-]+$/, 'Not a deck key')
  .describe('The deck’s public key')
export const DeckKeyParams = z.object({ key: DeckKey })

export const DeckCardLine = component(
  'DeckCardLine',
  z.object({
    slug: Slug,
    quantity: z.number().int().min(1).max(99),
  }),
  'A main-deck card and how many copies.',
)

export const DeckName = z
  .string()
  .trim()
  .min(1, 'Give the deck a name')
  .max(DECK_NAME_MAX, `Deck names are at most ${DECK_NAME_MAX} characters`)

const deckFields = {
  name: DeckName,
  description: z.string().max(DECK_DESCRIPTION_MAX).nullable().describe('Markdown, stored raw'),
  warlord: Slug.describe('Warlord slug'),
  allyFaction: Faction.nullable(),
  pledge: Slug.nullable().describe('The pledge slot (decision 4)'),
  synapse: Slug.nullable().describe('The synapse slot (Tyranids)'),
  format: FormatSlug,
  cards: z
    .array(DeckCardLine)
    .max(200)
    .describe(
      'Main-deck cards. The signature squad comes from the warlord; squad cards listed here are ignored.',
    ),
  tags: z
    .array(DeckTag)
    .max(DECK_TAGS.length)
    .transform((tags) => [...new Set(tags)]),
}

export const CreateDeckBody = component(
  'CreateDeckBody',
  z.object({
    ...deckFields,
    description: deckFields.description.default(null),
    allyFaction: deckFields.allyFaction.default(null),
    pledge: deckFields.pledge.default(null),
    synapse: deckFields.synapse.default(null),
    format: deckFields.format.default(DEFAULT_FORMAT),
    cards: deckFields.cards.default([]),
    tags: deckFields.tags.default([]),
  }),
)
export type CreateDeckBody = z.infer<typeof CreateDeckBody>

export const UpdateDeckBody = component(
  'UpdateDeckBody',
  z
    .object({
      ...deckFields,
      visibility: z
        .enum(['private', 'unlisted'])
        .describe('Use publish/unpublish to make a deck public'),
    })
    .partial(),
  'Only the fields sent change. `cards` replaces the whole main deck.',
)
export type UpdateDeckBody = z.infer<typeof UpdateDeckBody>

/** An unsaved deck, as the builder holds it; nothing is required, so it validates mid-build. */
export const DeckDraft = component(
  'DeckDraft',
  z.object({
    name: z.string().max(200).default(''),
    warlord: z.string().max(200).default(''),
    allyFaction: Faction.nullable().default(null),
    pledge: z.string().max(200).nullable().default(null),
    synapse: z.string().max(200).nullable().default(null),
    format: FormatSlug.default(DEFAULT_FORMAT),
    cards: z
      .array(z.object({ slug: z.string().min(1).max(200), quantity: z.number().int() }))
      .max(300)
      .default([]),
  }),
  'A deck as the rules engine reads it (no description or tags).',
)
export type DeckDraft = z.infer<typeof DeckDraft>

export const DeckIssue = component(
  'DeckIssue',
  z.object({
    code: z.string().describe('Machine-readable issue code, e.g. `card.too_many_copies`'),
    severity: z.enum(['error', 'warning']),
    message: z.string().describe('British English, ready to show'),
    card: z.string().optional().describe('Slug of the card concerned'),
  }),
)

export const DeckCounts = component(
  'DeckCounts',
  z.object({
    main: z.number().int(),
    signature: z.number().int(),
    pledge: z.number().int(),
    synapse: z.number().int(),
    total: z.number().int().describe('The size counted for the 50-card minimum'),
    byType: z.partialRecord(CardType, z.number().int()),
  }),
)

export const DeckValidation = component(
  'DeckValidation',
  z.object({
    valid: z.boolean(),
    errors: z.array(DeckIssue),
    warnings: z.array(DeckIssue),
    counts: DeckCounts,
  }),
  'The rules engine’s verdict. Invalid decks may be saved privately but not published.',
)
export type DeckValidation = z.infer<typeof DeckValidation>

export const DeckOwner = component(
  'DeckOwner',
  z.object({ username: z.string(), displayName: z.string().nullable() }),
)

export const DeckCardEntry = component(
  'DeckCardEntry',
  z.object({ quantity: z.number().int(), card: CardSummary }),
)

export const Deck = component(
  'Deck',
  z.object({
    key: z.string(),
    name: z.string(),
    description: z.string().nullable(),
    owner: DeckOwner,
    isOwner: z.boolean().describe('Whether the signed-in user owns it'),
    visibility: DeckVisibility,
    publishedAt: Timestamp.nullable(),
    createdAt: Timestamp,
    updatedAt: Timestamp,
    format: z.object({ slug: FormatSlug, name: z.string() }),
    warlord: CardSummary,
    allyFaction: Faction.nullable(),
    pledge: CardSummary.nullable(),
    synapse: CardSummary.nullable(),
    signatureSquad: z.array(DeckCardEntry).describe('Derived from the warlord'),
    cards: z.array(DeckCardEntry).describe('Main deck, by name'),
    tags: z.array(DeckTag),
    likes: z.object({ count: z.number().int(), likedByMe: z.boolean() }),
    commentCount: z.number().int(),
    copiedFrom: z
      .object({ key: z.string(), name: z.string() })
      .nullable()
      .describe('The deck it was copied from, while that deck is still visible'),
    validation: DeckValidation,
  }),
)
export type Deck = z.infer<typeof Deck>

export const DeckSummary = component(
  'DeckSummary',
  z.object({
    key: z.string(),
    name: z.string(),
    owner: DeckOwner,
    visibility: DeckVisibility,
    format: FormatSlug,
    warlord: z.object({ slug: z.string(), name: z.string(), faction: Faction }),
    allyFaction: Faction.nullable(),
    tags: z.array(DeckTag),
    likeCount: z.number().int(),
    publishedAt: Timestamp.nullable(),
    updatedAt: Timestamp,
  }),
)
export type DeckSummary = z.infer<typeof DeckSummary>

export const DeckPage = component('DeckPage', paginated(DeckSummary), 'A page of decks.')
export type DeckPage = z.infer<typeof DeckPage>

export const DECK_SORTS = ['published', 'updated', 'name', 'likes'] as const

const deckListQuery = {
  sort: z.enum(DECK_SORTS).default('published'),
  order: z
    .enum(['asc', 'desc'])
    .optional()
    .describe('Defaults to `asc` for `name`, otherwise `desc`'),
  page: pagination.page,
  pageSize: pagination.pageSize.default(20),
}

export const DeckSearchQuery = z.object({
  q: z.string().trim().max(100).optional().describe('Words in the deck name'),
  creator: z.string().trim().max(64).optional().describe('Part of the owner’s username'),
  warlord: multiValue(Slug).describe('Any of these warlords'),
  faction: multiValue(Faction).describe('Warlord faction, any of these'),
  ally: multiValue(Faction).describe('Allied faction, any of these'),
  tag: multiValue(DeckTag).describe('Has all of these tags'),
  format: multiValue(FormatSlug).describe('Any of these formats'),
  containsCard: multiValue(Slug).describe('Includes all of these cards (any slot)'),
  pack: multiValue(Slug).describe('Only decks whose every card comes from these packs'),
  owner: z
    .enum(['me'])
    .optional()
    .describe(
      '`me`: search your own decks instead, private and unlisted ones included (needs a session)',
    ),
  visibility: multiValue(DeckVisibility).describe(
    'Any of these visibilities; only useful with `owner=me`, as others see published decks only',
  ),
  ...deckListQuery,
})
export type DeckSearchQuery = z.infer<typeof DeckSearchQuery>

export const DeckListQuery = z.object({
  ...deckListQuery,
  sort: z.enum(DECK_SORTS).default('updated'),
})
export type DeckListQuery = z.infer<typeof DeckListQuery>

export const DeckWithValidation = component(
  'DeckEnvelope',
  z.object({ deck: Deck }),
  'A deck; `deck.validation` holds the rules check.',
)

const PROBLEMS_OWNED = [401, 403, 404] as const

export const createDeck = defineContract({
  method: 'POST',
  path: '/api/v1/decks',
  operationId: 'createDeck',
  summary: 'Create a deck',
  description:
    'Saves a private deck. The deck is validated; an invalid deck is still saved, with the problems in `deck.validation`. Unknown card slugs are rejected.',
  tags: ['Decks'],
  auth: 'user',
  body: CreateDeckBody,
  status: 201,
  response: DeckWithValidation,
  problems: [401, 429],
})

export const getDeck = defineContract({
  method: 'GET',
  path: '/api/v1/decks/{key}',
  operationId: 'getDeck',
  summary: 'Get a deck',
  description: 'Published and unlisted decks are visible to anyone; private decks to their owner.',
  tags: ['Decks'],
  params: DeckKeyParams,
  response: DeckWithValidation,
  problems: [404],
})

export const updateDeck = defineContract({
  method: 'PATCH',
  path: '/api/v1/decks/{key}',
  operationId: 'updateDeck',
  summary: 'Update a deck',
  description:
    'Owner only. A published deck must stay valid: a change that breaks it is refused with 409 (unpublish it first to save a draft).',
  tags: ['Decks'],
  auth: 'user',
  params: DeckKeyParams,
  body: UpdateDeckBody,
  response: DeckWithValidation,
  problems: [...PROBLEMS_OWNED, 409],
})

export const deleteDeck = defineContract({
  method: 'DELETE',
  path: '/api/v1/decks/{key}',
  operationId: 'deleteDeck',
  summary: 'Delete a deck',
  description: 'Owner (or an administrator) only.',
  tags: ['Decks'],
  auth: 'user',
  params: DeckKeyParams,
  status: 204,
  problems: PROBLEMS_OWNED,
})

export const copyDeck = defineContract({
  method: 'POST',
  path: '/api/v1/decks/{key}/copy',
  operationId: 'copyDeck',
  summary: 'Copy a deck',
  description: 'Copies any deck you can see into a new private deck of yours.',
  tags: ['Decks'],
  auth: 'user',
  params: DeckKeyParams,
  status: 201,
  response: DeckWithValidation,
  problems: [401, 404, 429],
})

export const publishDeck = defineContract({
  method: 'POST',
  path: '/api/v1/decks/{key}/publish',
  operationId: 'publishDeck',
  summary: 'Publish a deck',
  description: 'Owner only. Refused with 409 while the deck is invalid; `errors` lists why.',
  tags: ['Decks'],
  auth: 'user',
  params: DeckKeyParams,
  response: DeckWithValidation,
  problems: [...PROBLEMS_OWNED, 409],
})

export const unpublishDeck = defineContract({
  method: 'POST',
  path: '/api/v1/decks/{key}/unpublish',
  operationId: 'unpublishDeck',
  summary: 'Unpublish a deck',
  description: 'Owner only. The deck becomes private again.',
  tags: ['Decks'],
  auth: 'user',
  params: DeckKeyParams,
  response: DeckWithValidation,
  problems: PROBLEMS_OWNED,
})

export const validateDeckDraft = defineContract({
  method: 'POST',
  path: '/api/v1/decks/validate',
  operationId: 'validateDeck',
  summary: 'Validate an unsaved deck',
  description: 'Runs the deck-construction rules on a deck in progress. Nothing is saved.',
  tags: ['Decks'],
  body: DeckDraft,
  response: DeckValidation,
})

export const LikeState = component(
  'LikeState',
  z.object({ liked: z.boolean(), count: z.number().int() }),
)

export const likeDeck = defineContract({
  method: 'PUT',
  path: '/api/v1/decks/{key}/like',
  operationId: 'likeDeck',
  summary: 'Like a deck',
  description: 'Published decks only. Liking twice is harmless.',
  tags: ['Decks'],
  auth: 'user',
  params: DeckKeyParams,
  response: LikeState,
  problems: [401, 404],
})

export const unlikeDeck = defineContract({
  method: 'DELETE',
  path: '/api/v1/decks/{key}/like',
  operationId: 'unlikeDeck',
  summary: 'Remove your like',
  tags: ['Decks'],
  auth: 'user',
  params: DeckKeyParams,
  response: LikeState,
  problems: [401, 404],
})

export const searchDecks = defineContract({
  method: 'GET',
  path: '/api/v1/decks',
  operationId: 'searchDecks',
  summary: 'Search published decks',
  description:
    'Filters combine with AND; multi-value filters accept repeats or commas. With `owner=me` it searches the signed-in user’s own decks, drafts included.',
  tags: ['Decks'],
  query: DeckSearchQuery,
  response: DeckPage,
  problems: [401],
})

export const listUserDecks = defineContract({
  method: 'GET',
  path: '/api/v1/users/{username}/decks',
  operationId: 'listUserDecks',
  summary: 'List a user’s decks',
  description: 'Published decks; every deck when the user is you.',
  tags: ['Decks'],
  params: z.object({ username: z.string().min(1).max(64) }),
  query: DeckListQuery,
  response: DeckPage,
  problems: [404],
})

export const listMyDecks = defineContract({
  method: 'GET',
  path: '/api/v1/me/decks',
  operationId: 'listMyDecks',
  summary: 'List your decks',
  description: 'Every deck you own, private ones included.',
  tags: ['Decks'],
  auth: 'user',
  query: DeckListQuery,
  response: DeckPage,
  problems: [401],
})

export const listLikedDecks = defineContract({
  method: 'GET',
  path: '/api/v1/me/liked-decks',
  operationId: 'listLikedDecks',
  summary: 'List decks you like',
  description: 'Published decks only.',
  tags: ['Decks'],
  auth: 'user',
  query: DeckListQuery,
  response: DeckPage,
  problems: [401],
})

// ---------------------------------------------------------------------------
// Import and export
// ---------------------------------------------------------------------------

export const IMPORT_FORMATS = ['conquestdb', 'cardgamedb', 'octgn', 'tts'] as const
export const ImportFormat = component('ImportFormat', z.enum(IMPORT_FORMATS))

export const ImportDeckBody = component(
  'ImportDeckBody',
  z.object({
    format: ImportFormat.describe('The format of `text`'),
    text: z.string().min(1).max(500_000),
    deckFormat: FormatSlug.default(DEFAULT_FORMAT).describe('The play format to validate against'),
  }),
)

export const ImportedDeck = component(
  'ImportedDeck',
  z.object({
    deck: DeckDraft.describe('Ready to send to `POST /api/v1/decks` (add a description and tags)'),
    validation: DeckValidation,
    unresolved: z
      .array(z.object({ name: z.string(), quantity: z.number().int() }))
      .describe('Lines whose card could not be found; they are left out of `deck`'),
    notes: z.array(z.string()).describe('What the importer changed or inferred'),
  }),
)
export type ImportedDeck = z.infer<typeof ImportedDeck>

export const importDeck = defineContract({
  method: 'POST',
  path: '/api/v1/decks/import',
  operationId: 'importDeck',
  summary: 'Parse a deck list',
  description:
    'Reads a deck in the old ConquestDB text format, a CardgameDB or OCTGN list, or a Tabletop Simulator saved object. Nothing is saved.',
  tags: ['Decks'],
  body: ImportDeckBody,
  response: ImportedDeck,
  problems: [429],
})

export const EXPORT_FORMATS = ['text', 'tts-json', 'octgn'] as const

export const DeckExport = component(
  'DeckExport',
  z.object({
    format: z.enum(EXPORT_FORMATS),
    fileName: z.string(),
    mediaType: z.string(),
    content: z.string(),
  }),
  'An export, as text for the client to copy or download.',
)

export const exportDeck = defineContract({
  method: 'GET',
  path: '/api/v1/decks/{key}/export',
  operationId: 'exportDeck',
  summary: 'Export a deck',
  description:
    '`text` is the old site’s plain-text format (what the Iridial endpoint serves), `tts-json` a Tabletop Simulator saved object, `octgn` an OCTGN-style list.',
  tags: ['Decks'],
  params: DeckKeyParams,
  query: z.object({ format: z.enum(EXPORT_FORMATS).default('text') }),
  response: DeckExport,
  problems: [404],
})

export const DeckStats = component(
  'DeckStats',
  z.object({
    cardCount: z.number().int().describe('Main deck plus signature squad'),
    byType: z.partialRecord(CardType, z.number().int()),
    costCurve: z
      .array(z.object({ cost: z.number().int(), count: z.number().int() }))
      .describe('Copies by printed cost; cards without a cost are left out'),
    averageCost: z.number().nullable(),
    byFaction: z.partialRecord(Faction, z.number().int()),
    commandIcons: z.number().int(),
    shields: z.number().int().describe('Total shield icons'),
    shieldCards: z.number().int().describe('Copies with at least one shield icon'),
  }),
  'Figures for the advanced deck page (main deck and signature squad).',
)

export const getDeckStats = defineContract({
  method: 'GET',
  path: '/api/v1/decks/{key}/stats',
  operationId: 'getDeckStats',
  summary: 'Get deck statistics',
  tags: ['Decks'],
  params: DeckKeyParams,
  response: DeckStats,
  problems: [404],
})

// ---------------------------------------------------------------------------
// The builder's card filter
// ---------------------------------------------------------------------------

export const LegalCard = component(
  'LegalCard',
  z.object({
    card: CardSummary,
    legal: z.boolean(),
    maxCopies: z.number().int().describe('0 when the card may not be included'),
    illegalReason: z.string().nullable(),
    warnings: z.array(z.string()).describe('E.g. a ban that does not block deck-building'),
  }),
)

export const LegalCardPage = component('LegalCardPage', paginated(LegalCard))

const legalCardsQuery = {
  warlord: Slug.describe('The deck’s warlord'),
  ally: Faction.optional().describe('The allied faction'),
  pledge: Slug.optional().describe('The pledge (Holy Crusade restricts the other cards)'),
  format: FormatSlug.default(DEFAULT_FORMAT),
  includeIllegal: queryBoolean().describe('Also list cards the deck may not include'),
}

export const LegalCardsQuery = CardSearchQuery.extend(legalCardsQuery)
export type LegalCardsQuery = z.infer<typeof LegalCardsQuery>

export const listLegalCards = defineContract({
  method: 'GET',
  path: '/api/v1/cards/legal',
  operationId: 'listLegalCards',
  summary: 'Cards a deck may include',
  description:
    'Every `/api/v1/cards` filter, plus the deck context. Each card carries the most copies allowed; with `includeIllegal=true` illegal cards are listed too, with the reason.',
  tags: ['Decks'],
  query: LegalCardsQuery,
  response: LegalCardPage,
  problems: [404],
})
