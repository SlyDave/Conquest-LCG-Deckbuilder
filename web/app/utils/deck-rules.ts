/**
 * Client-side glue for the shared rules engine: API card objects become `RulesCard`s, API
 * formats become `Format`s, and issue codes get short headings for the validity panel.
 */
import type { CardSummary } from '#shared/api/cards'
import type { DeckValidation } from '#shared/api/decks'
import type { CardType, DeckTag, Faction } from '#shared/domain'
import { DECK_TAG_NAMES, FACTION_NAMES } from '#shared/domain'
import {
  CORE_CONSTRUCTION,
  type Format,
  type FormatSlug,
  type IssueCode,
  type RulesCard,
  type SquadEntry,
} from '#shared/rules'

/** A card the builder knows about: the API summary plus, for warlords, the squad. */
export interface BuilderCard extends CardSummary {
  squad?: SquadEntry[]
}

export function toRulesCard(card: BuilderCard): RulesCard {
  return {
    slug: card.slug,
    name: card.name,
    faction: card.faction,
    loyalty: card.loyalty,
    type: card.type,
    isPledge: card.isPledge,
    traits: card.traits,
    pack: card.pack.slug,
    deckLimit: card.deckLimit,
    warlord: card.type === 'warlord' ? { signatureSquad: card.squad ?? [] } : null,
  }
}

/** The shape of GET /api/v1/formats/{slug} that the builder needs. */
export interface ApiFormat {
  slug: string
  name: string
  description: string | null
  rules: {
    allowedPacks: string[] | null
    banMode: 'warn' | 'error' | 'ignore'
    errata: 'none' | 'latest' | 'optional'
    minimumDeckSize: number
    maxCopies: number
    deckNameMax: number
    pledgeCountsTowardsMinimum: boolean
  }
  banned?: { card: { slug: string } }[]
}

export function toRulesFormat(format: ApiFormat): Format {
  return {
    slug: format.slug,
    name: format.name,
    description: format.description ?? '',
    allowedPacks: format.rules.allowedPacks ? new Set(format.rules.allowedPacks) : null,
    banList: new Set((format.banned ?? []).map((b) => b.card.slug)),
    banMode: format.rules.banMode,
    errata: format.rules.errata,
    pledgeCountsTowardsMinimum: format.rules.pledgeCountsTowardsMinimum,
    minimumDeckSize: format.rules.minimumDeckSize,
    maxCopies: format.rules.maxCopies,
    deckNameMax: format.rules.deckNameMax,
  }
}

export const FORMAT_LABELS: Record<FormatSlug, string> = {
  ffg: 'FFG',
  apoka: 'Apoka',
  'anything-goes': 'Anything Goes',
}

/** A format to validate with before the real one has loaded: every pack, no bans. */
export function fallbackFormat(slug: FormatSlug): Format {
  return {
    slug,
    name: FORMAT_LABELS[slug],
    description: '',
    allowedPacks: null,
    banList: new Set(),
    banMode: 'ignore',
    errata: 'none',
    ...CORE_CONSTRUCTION,
  }
}

/** Short headings for issue codes; the engine's own message gives the detail. */
export const ISSUE_TITLES: Record<IssueCode, string> = {
  'deck.name.empty': 'Deck needs a name',
  'deck.name.too_long': 'Name too long',
  'deck.too_few_cards': 'Too few cards',
  'warlord.missing': 'No warlord',
  'warlord.not_found': 'Unknown warlord',
  'warlord.not_a_warlord': 'Not a warlord',
  'ally.same_as_main': 'Ally is your own faction',
  'ally.not_allowed': 'Ally not allowed',
  'signature.wrong_quantity': 'Signature squad altered',
  'pledge.not_found': 'Unknown pledge',
  'pledge.not_a_pledge': 'Not a pledge',
  'pledge.not_allowed_for_warlord': 'Pledge not allowed',
  'pledge.in_main_deck': 'Pledge in the main deck',
  'synapse.missing': 'Synapse unit needed',
  'synapse.not_found': 'Unknown synapse unit',
  'synapse.not_a_synapse': 'Not a synapse unit',
  'synapse.not_allowed': 'Synapse not allowed',
  'synapse.in_main_deck': 'Synapse in the main deck',
  'card.not_found': 'Unknown card',
  'card.invalid_quantity': 'Invalid quantity',
  'card.token': 'Token in deck',
  'card.warlord': 'Warlord in deck',
  'card.signature': 'Signature card outside its squad',
  'card.not_in_format': 'Not legal in this format',
  'card.banned': 'Banned card',
  'card.too_many_copies': 'Too many copies',
  'card.faction_not_allowed': 'Faction not allowed',
  'card.loyal_other_faction': 'Loyal card of another faction',
  'card.neutral_unit_not_allowed': 'Neutral unit not allowed',
  'card.forbidden_by_warlord': 'Forbidden by your warlord',
  'card.required_trait_missing': 'Missing required trait',
}

export function issueTitle(code: string): string {
  return (ISSUE_TITLES as Record<string, string>)[code] ?? 'Deck-building issue'
}

/** Main-deck sections in display order. */
export const DECK_SECTION_TYPES = [
  'army',
  'attachment',
  'event',
  'support',
] as const satisfies readonly CardType[]
export type DeckSectionType = (typeof DECK_SECTION_TYPES)[number]

export const SECTION_LABELS: Record<DeckSectionType, string> = {
  army: 'Army',
  attachment: 'Attachment',
  event: 'Event',
  support: 'Support',
}

export function factionLabel(faction: Faction | null | undefined): string {
  return faction ? FACTION_NAMES[faction] : 'None'
}

export function tagLabel(tag: DeckTag): string {
  return DECK_TAG_NAMES[tag]
}

/** A compact summary line, e.g. "50 / 50 · 2 errors · 1 warning". */
export function validationSummary(v: Pick<DeckValidation, 'errors' | 'warnings'>): string {
  const parts: string[] = []
  if (v.errors.length)
    parts.push(`${v.errors.length} ${v.errors.length === 1 ? 'error' : 'errors'}`)
  if (v.warnings.length) {
    parts.push(`${v.warnings.length} ${v.warnings.length === 1 ? 'warning' : 'warnings'}`)
  }
  return parts.length ? parts.join(' · ') : 'No problems found'
}

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})
export function formatDate(iso: string | null | undefined): string {
  return iso ? dateFormat.format(new Date(iso)) : ''
}
