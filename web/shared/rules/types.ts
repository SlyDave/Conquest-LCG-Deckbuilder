/**
 * Types for the deck-construction rules engine.
 *
 * The engine is pure TypeScript with no database or Nuxt imports, so the builder (browser), the
 * importers and the save validation (server) all run exactly the same rules.
 */
import type { CardType, Faction, Loyalty } from '../domain'

export type { CardType, Faction, Loyalty }

/** One line of a warlord's signature squad, as stored in the card data. */
export interface SquadEntry {
  slug: string
  quantity: number
}

/**
 * The minimal card shape the engine needs. The seed `cards.json` rows and the API card objects are
 * structurally compatible with it (extra fields are ignored).
 */
export interface RulesCard {
  slug: string
  name: string
  faction: Faction
  loyalty: Loyalty
  type: CardType
  isPledge: boolean
  traits: readonly string[]
  /** Pack slug, used for format legality. */
  pack: string
  /** Printed per-deck limit (3 for normal cards, 1 for pledges and synapses). */
  deckLimit: number
  /** Present on warlords only. */
  warlord?: { signatureSquad: readonly SquadEntry[] } | null
}

export interface CardLookup {
  getBySlug(slug: string): RulesCard | undefined
}

export interface DeckCardEntry {
  slug: string
  quantity: number
}

export interface DeckInput {
  name: string
  /** Warlord slug ('' when not chosen yet). */
  warlord: string
  allyFaction: Faction | null
  /** The optional pledge, in its own slot (decision 4). */
  pledge: string | null
  /** The Tyranid synapse unit, in its own slot, outside the deck count. */
  synapse: string | null
  /** Format slug, informational: the format object itself is passed to `validateDeck`. */
  format: string
  /**
   * Main-deck cards. The signature squad is derived from the warlord, but explicit signature
   * entries are accepted and checked against the squad.
   */
  cards: readonly DeckCardEntry[]
}

export type BanMode = 'warn' | 'error' | 'ignore'

export type ErrataPolicy = 'none' | 'latest' | 'optional'

/** A play format (decision 17). */
export interface Format {
  slug: string
  name: string
  description: string
  /** Packs whose cards are legal; `null` means every pack. */
  allowedPacks: ReadonlySet<string> | null
  /** Banned card slugs. */
  banList: ReadonlySet<string>
  /** How bans are treated while deck-building. Apoka bans act in play only, so 'warn' (decision 18). */
  banMode: BanMode
  /** Which card text is expected in play; informational for the UI. */
  errata: ErrataPolicy
  /** Decision 3 (pending): whether the pledge counts towards the minimum deck size. */
  pledgeCountsTowardsMinimum: boolean
  minimumDeckSize: number
  maxCopies: number
  deckNameMax: number
}

export type IssueSeverity = 'error' | 'warning'

export type IssueCode =
  | 'deck.name.empty'
  | 'deck.name.too_long'
  | 'deck.too_few_cards'
  | 'warlord.missing'
  | 'warlord.not_found'
  | 'warlord.not_a_warlord'
  | 'ally.same_as_main'
  | 'ally.not_allowed'
  | 'signature.wrong_quantity'
  | 'pledge.not_found'
  | 'pledge.not_a_pledge'
  | 'pledge.not_allowed_for_warlord'
  | 'pledge.in_main_deck'
  | 'synapse.missing'
  | 'synapse.not_found'
  | 'synapse.not_a_synapse'
  | 'synapse.not_allowed'
  | 'synapse.in_main_deck'
  | 'card.not_found'
  | 'card.invalid_quantity'
  | 'card.token'
  | 'card.warlord'
  | 'card.signature'
  | 'card.not_in_format'
  | 'card.banned'
  | 'card.too_many_copies'
  | 'card.faction_not_allowed'
  | 'card.loyal_other_faction'
  | 'card.neutral_unit_not_allowed'
  | 'card.forbidden_by_warlord'
  | 'card.required_trait_missing'

export interface Issue {
  code: IssueCode
  severity: IssueSeverity
  /** British English, ready to show to the user. */
  message: string
  /** The offending card, when the issue is about one. */
  card?: string
}

export interface DeckCounts {
  /** Non-signature main-deck cards (pledge and synapse excluded). */
  main: number
  signature: number
  /** 1 when a pledge is chosen. */
  pledge: number
  /** 1 when a synapse is chosen; never counts towards the minimum. */
  synapse: number
  /** The deck size as counted for the minimum: main + signature (+ pledge when the format says so). */
  total: number
  /** Main and signature cards by type. */
  byType: Partial<Record<CardType, number>>
}

export interface DeckValidation {
  valid: boolean
  errors: Issue[]
  warnings: Issue[]
  counts: DeckCounts
}
