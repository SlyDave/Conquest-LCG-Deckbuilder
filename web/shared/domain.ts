/**
 * Domain vocabularies shared by the database schema, the API contracts and the client.
 * Kept free of runtime dependencies so the browser bundle can import it.
 */

export const FACTIONS = [
  'astra-militarum',
  'space-marines',
  'tau',
  'eldar',
  'dark-eldar',
  'chaos',
  'orks',
  'tyranids',
  'necrons',
  'neutral',
] as const
export type Faction = (typeof FACTIONS)[number]

/** Display names, as printed on the cards (and as the old site wrote them in deck lists). */
export const FACTION_NAMES: Record<Faction, string> = {
  'astra-militarum': 'Astra Militarum',
  'space-marines': 'Space Marines',
  tau: 'Tau',
  eldar: 'Eldar',
  'dark-eldar': 'Dark Eldar',
  chaos: 'Chaos',
  orks: 'Orks',
  tyranids: 'Tyranids',
  necrons: 'Necrons',
  neutral: 'Neutral',
}

export const LOYALTIES = ['common', 'loyal', 'signature'] as const
export type Loyalty = (typeof LOYALTIES)[number]

export const CARD_TYPES = [
  'warlord',
  'army',
  'attachment',
  'event',
  'support',
  'synapse',
  'token',
] as const
export type CardType = (typeof CARD_TYPES)[number]

export const USER_ROLES = ['user', 'moderator', 'admin'] as const
export type UserRole = (typeof USER_ROLES)[number]

export const DECK_VISIBILITY = ['private', 'unlisted', 'published'] as const
export type DeckVisibility = (typeof DECK_VISIBILITY)[number]

export const DECK_SECTIONS = [
  'signature',
  'pledge',
  'synapse',
  'army',
  'attachment',
  'event',
  'support',
] as const
export type DeckSection = (typeof DECK_SECTIONS)[number]

/** Deck tags an owner may set (the old site's `valid_tags`, as slugs). */
export const DECK_TAGS = [
  'mono-core',
  'three-cores',
  'casual',
  'competitive',
  'historical',
] as const
export type DeckTag = (typeof DECK_TAGS)[number]

export const DECK_TAG_NAMES: Record<DeckTag, string> = {
  'mono-core': 'Mono-Core',
  'three-cores': 'Three Cores',
  casual: 'Casual',
  competitive: 'Competitive',
  historical: 'Historical',
}

/** What a pack is as a product: the Core Set, a deluxe expansion, or a war pack in a cycle. */
export const PACK_KINDS = ['core-set', 'deluxe-expansion', 'war-pack'] as const
export type PackKind = (typeof PACK_KINDS)[number]

export const PACK_KIND_NAMES: Record<PackKind, string> = {
  'core-set': 'Core Set',
  'deluxe-expansion': 'Deluxe expansion',
  'war-pack': 'War pack',
}

/** The most copies of one product a collection records (three Core Sets is the usual maximum). */
export const COLLECTION_MAX_COPIES = 3
