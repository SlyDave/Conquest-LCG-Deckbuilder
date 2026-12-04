/**
 * Whole-deck validation, run on save and import and shown live in the builder.
 */
import { allowedAllies } from './alliance'
import { banIssue, canInclude, factionName, type InclusionContext } from './legality'
import { FACTION_RULES } from './warlordRules'
import type {
  CardLookup,
  DeckCounts,
  DeckInput,
  DeckValidation,
  Format,
  Issue,
  IssueCode,
  RulesCard,
  SquadEntry,
} from './types'

/** Builds a `CardLookup` over an in-memory card list. */
export function createCardLookup<T extends RulesCard>(
  cards: Iterable<T>,
): CardLookup & {
  getBySlug(slug: string): T | undefined
} {
  const bySlug = new Map<string, T>()
  for (const card of cards) bySlug.set(card.slug, card)
  return { getBySlug: (slug) => bySlug.get(slug) }
}

/** The warlord's signature squad, from the card data. */
export function signatureSquadOf(warlord: RulesCard): readonly SquadEntry[] {
  return warlord.warlord?.signatureSquad ?? []
}

export function signatureSquadSize(warlord: RulesCard): number {
  return signatureSquadOf(warlord).reduce((sum, entry) => sum + entry.quantity, 0)
}

/** Whether the warlord's faction must include a synapse unit. */
export function requiresSynapse(warlord: Pick<RulesCard, 'faction'>): boolean {
  return FACTION_RULES[warlord.faction]?.requiresSynapse === true
}

class IssueList {
  readonly errors: Issue[] = []
  readonly warnings: Issue[] = []
  private readonly seen = new Set<string>()

  add(issue: Issue): void {
    const key = `${issue.code}|${issue.card ?? ''}|${issue.message}`
    if (this.seen.has(key)) return
    this.seen.add(key)
    ;(issue.severity === 'error' ? this.errors : this.warnings).push(issue)
  }

  error(code: IssueCode, message: string, card?: string): void {
    this.add({ code, severity: 'error', message, ...(card === undefined ? {} : { card }) })
  }
}

function isPositiveInteger(value: number): boolean {
  return Number.isInteger(value) && value > 0
}

export function validateDeck(deck: DeckInput, lookup: CardLookup, format: Format): DeckValidation {
  const issues = new IssueList()
  const counts: DeckCounts = { main: 0, signature: 0, pledge: 0, synapse: 0, total: 0, byType: {} }
  const addType = (card: RulesCard, quantity: number) => {
    counts.byType[card.type] = (counts.byType[card.type] ?? 0) + quantity
  }

  // Name (decision 20).
  const name = deck.name.trim()
  if (name.length === 0) issues.error('deck.name.empty', 'Give the deck a name.')
  else if (name.length > format.deckNameMax) {
    issues.error(
      'deck.name.too_long',
      `The deck name is ${name.length} characters long; the maximum is ${format.deckNameMax}.`,
    )
  }

  // Warlord.
  let warlord: RulesCard | undefined
  if (!deck.warlord) {
    issues.error('warlord.missing', 'Choose a warlord.')
  } else {
    const card = lookup.getBySlug(deck.warlord)
    if (!card) issues.error('warlord.not_found', `Unknown warlord “${deck.warlord}”.`, deck.warlord)
    else if (card.type !== 'warlord') {
      issues.error('warlord.not_a_warlord', `${card.name} is not a warlord.`, card.slug)
    } else {
      warlord = card
      if (format.allowedPacks !== null && !format.allowedPacks.has(card.pack)) {
        issues.error(
          'card.not_in_format',
          `${card.name} is not legal in the ${format.name} format.`,
          card.slug,
        )
      }
      const ban = banIssue(card, format)
      if (ban) issues.add(ban)
    }
  }

  // Ally (decision 8).
  if (warlord && deck.allyFaction !== null) {
    if (deck.allyFaction === warlord.faction) {
      issues.error('ally.same_as_main', 'The allied faction cannot be the warlord’s own faction.')
    } else if (!allowedAllies(warlord).includes(deck.allyFaction)) {
      const allowed = allowedAllies(warlord).map(factionName)
      issues.error(
        'ally.not_allowed',
        allowed.length === 0
          ? `${warlord.name} cannot take an allied faction.`
          : `${warlord.name} may only ally with ${allowed.join(' or ')}, not ${factionName(deck.allyFaction)}.`,
      )
    }
  }

  // Pledge slot (decisions 4 and 5).
  let pledge: RulesCard | undefined
  if (deck.pledge) {
    const card = lookup.getBySlug(deck.pledge)
    if (!card) issues.error('pledge.not_found', `Unknown pledge “${deck.pledge}”.`, deck.pledge)
    else if (!card.isPledge) {
      issues.error('pledge.not_a_pledge', `${card.name} is not a pledge.`, card.slug)
    } else {
      pledge = card
      counts.pledge = 1
    }
  }

  const context: InclusionContext | undefined = warlord && {
    warlord,
    allyFaction: deck.allyFaction,
    format,
    pledge: pledge ?? null,
  }
  const check = (card: RulesCard): number => {
    if (!context) return Infinity
    const result = canInclude(card, context)
    for (const warning of result.warnings) issues.add(warning)
    if (!result.ok) issues.error(result.code!, result.reason!, card.slug)
    return result.ok ? result.maxCopies : Infinity
  }

  if (pledge) check(pledge)

  // Synapse slot.
  if (deck.synapse) {
    const card = lookup.getBySlug(deck.synapse)
    if (!card) issues.error('synapse.not_found', `Unknown synapse “${deck.synapse}”.`, deck.synapse)
    else if (card.type !== 'synapse') {
      issues.error('synapse.not_a_synapse', `${card.name} is not a synapse unit.`, card.slug)
    } else if (warlord && !requiresSynapse(warlord)) {
      issues.error(
        'synapse.not_allowed',
        `Only Tyranids decks include a synapse unit (${card.name}).`,
        card.slug,
      )
    } else {
      counts.synapse = 1
      check(card)
    }
  } else if (warlord && requiresSynapse(warlord)) {
    issues.error(
      'synapse.missing',
      `${factionName(warlord.faction)} decks must include exactly one synapse unit.`,
    )
  }

  // Signature squad, derived from the warlord (decision 2); explicit entries must match it.
  const squad = new Map<string, number>()
  if (warlord) {
    for (const entry of signatureSquadOf(warlord)) {
      squad.set(entry.slug, (squad.get(entry.slug) ?? 0) + entry.quantity)
    }
    for (const [slug, quantity] of squad) {
      counts.signature += quantity
      const card = lookup.getBySlug(slug)
      if (card) {
        addType(card, quantity)
        if (format.allowedPacks !== null && !format.allowedPacks.has(card.pack)) {
          issues.error(
            'card.not_in_format',
            `${card.name} is not legal in the ${format.name} format.`,
            card.slug,
          )
        }
      }
    }
  }
  const explicitSquad = new Map<string, number>()

  // Main deck: copies are summed per title across every entry (decision 1).
  const titles = new Map<string, { card: RulesCard; quantity: number; max: number }>()
  for (const entry of deck.cards) {
    const card = lookup.getBySlug(entry.slug)
    if (!card) {
      issues.error('card.not_found', `Unknown card “${entry.slug}”.`, entry.slug)
      continue
    }
    if (!isPositiveInteger(entry.quantity)) {
      issues.error(
        'card.invalid_quantity',
        `${card.name} has an invalid quantity (${entry.quantity}).`,
        card.slug,
      )
      continue
    }
    if (squad.has(card.slug)) {
      explicitSquad.set(card.slug, (explicitSquad.get(card.slug) ?? 0) + entry.quantity)
      continue
    }
    if (card.isPledge && card.loyalty !== 'signature') {
      issues.error(
        'pledge.in_main_deck',
        `${card.name} is a pledge and belongs in the pledge slot, not the main deck.`,
        card.slug,
      )
      continue
    }
    if (card.type === 'synapse') {
      issues.error(
        'synapse.in_main_deck',
        `${card.name} is a synapse unit and belongs in the synapse slot, not the main deck.`,
        card.slug,
      )
      continue
    }
    counts.main += entry.quantity
    addType(card, entry.quantity)
    const title = titles.get(card.name)
    if (title) title.quantity += entry.quantity
    else titles.set(card.name, { card, quantity: entry.quantity, max: check(card) })
  }

  for (const [slug, quantity] of explicitSquad) {
    const expected = squad.get(slug)!
    if (quantity !== expected) {
      const card = lookup.getBySlug(slug)!
      issues.error(
        'signature.wrong_quantity',
        `The signature squad includes ${expected}× ${card.name}, not ${quantity}.`,
        slug,
      )
    }
  }

  for (const { card, quantity, max } of titles.values()) {
    if (quantity > max) {
      issues.error(
        'card.too_many_copies',
        `A deck may include at most ${max} ${max === 1 ? 'copy' : 'copies'} of ${card.name}; this one has ${quantity}.`,
        card.slug,
      )
    }
  }

  // Minimum size (decision 2; decision 3 via the format).
  counts.total =
    counts.main + counts.signature + (format.pledgeCountsTowardsMinimum ? counts.pledge : 0)
  if (warlord && counts.total < format.minimumDeckSize) {
    issues.error(
      'deck.too_few_cards',
      `The deck has ${counts.total} cards; it needs at least ${format.minimumDeckSize}, not counting the warlord${requiresSynapse(warlord) ? ' or the synapse unit' : ''}${format.pledgeCountsTowardsMinimum ? '' : ' or the pledge'}.`,
    )
  }

  return {
    valid: issues.errors.length === 0,
    errors: issues.errors,
    warnings: issues.warnings,
    counts,
  }
}
