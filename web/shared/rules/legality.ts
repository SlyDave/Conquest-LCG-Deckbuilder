/**
 * `canInclude` is the single card-legality check (decision 8). The builder's card filter, the live
 * add check, the importers and save validation all call it, so they cannot disagree.
 */
import { FACTION_NAMES } from '../domain'
import { isAllowedAlly } from './alliance'
import { isPackLegal } from './formats'
import {
  FACTION_RULES,
  PLEDGE_RULES,
  WARLORD_RULES,
  type CardAllowance,
  type CardRestriction,
} from './warlordRules'
import type { Faction, Format, Issue, IssueCode, RulesCard } from './types'

export interface InclusionContext {
  warlord: RulesCard
  /** The declared ally. An ally the warlord may not choose is treated as no ally. */
  allyFaction: Faction | null
  format: Format
  /** The deck's pledge, if any (Holy Crusade restricts the other cards). */
  pledge?: RulesCard | null
}

export interface Inclusion {
  ok: boolean
  code?: IssueCode
  /** British English explanation when `ok` is false. */
  reason?: string
  /** Copies allowed in the deck; 0 when the card is not allowed. */
  maxCopies: number
  /** Non-blocking issues, such as a ban in the Apoka format. */
  warnings: Issue[]
}

export function hasTrait(card: Pick<RulesCard, 'traits'>, trait: string): boolean {
  const wanted = trait.toLowerCase()
  return card.traits.some((t) => t.toLowerCase() === wanted)
}

export function factionName(faction: string): string {
  return (FACTION_NAMES as Record<string, string>)[faction] ?? faction
}

function matchesAllowance(card: RulesCard, allowance: CardAllowance): boolean {
  return (
    allowance.factions.includes(card.faction) &&
    allowance.types.includes(card.type) &&
    allowance.loyalties.includes(card.loyalty) &&
    (allowance.requiredTrait === undefined || hasTrait(card, allowance.requiredTrait))
  )
}

function matchesRestriction(card: RulesCard, restriction: CardRestriction): boolean {
  return (
    (restriction.factions === undefined || restriction.factions.includes(card.faction)) &&
    (restriction.types === undefined || restriction.types.includes(card.type)) &&
    (restriction.trait === undefined || hasTrait(card, restriction.trait))
  )
}

function reject(code: IssueCode, reason: string): Inclusion {
  return { ok: false, code, reason, maxCopies: 0, warnings: [] }
}

export function canInclude(card: RulesCard, context: InclusionContext): Inclusion {
  const { warlord, format } = context
  const mainFaction = warlord.faction
  const warlordRule = WARLORD_RULES[warlord.slug]
  const factionRule = FACTION_RULES[mainFaction]
  const rules = [warlordRule, factionRule].filter((rule) => rule !== undefined)
  const ally =
    context.allyFaction !== null && isAllowedAlly(warlord, context.allyFaction)
      ? context.allyFaction
      : null
  const deckName = `${factionName(mainFaction)} deck`

  // Cards that are never deck cards.
  if (card.type === 'token') {
    return reject('card.token', `${card.name} is a token and cannot be included in a deck.`)
  }
  if (card.type === 'warlord') {
    return reject(
      'card.warlord',
      `${card.name} is a warlord; choose it as the warlord rather than adding it to the deck.`,
    )
  }
  if (card.loyalty === 'signature') {
    return reject(
      'card.signature',
      `${card.name} is a signature card and can only be included as part of its warlord's signature squad.`,
    )
  }

  // Format legality (decision 17).
  if (!isPackLegal(format, card.pack)) {
    return reject('card.not_in_format', `${card.name} is not legal in the ${format.name} format.`)
  }

  // Warlord and pledge restrictions.
  for (const rule of rules) {
    for (const restriction of rule.forbiddenCards ?? []) {
      if (matchesRestriction(card, restriction)) {
        return reject('card.forbidden_by_warlord', `${restriction.description} (${card.name})`)
      }
    }
  }
  if (card.isPledge && rules.some((rule) => rule.pledgeAllowed === false)) {
    return reject(
      'pledge.not_allowed_for_warlord',
      `${warlord.name} cannot include a pledge other than those in the signature squad (${card.name}).`,
    )
  }
  const pledge = context.pledge
  if (pledge && pledge.slug !== card.slug) {
    const required = PLEDGE_RULES[pledge.slug]?.requiredTraitForOthers
    if (required !== undefined && !hasTrait(card, required)) {
      return reject(
        'card.required_trait_missing',
        `${pledge.name} requires every other non-signature card to be ${required}; ${card.name} is not.`,
      )
    }
  }

  // Faction legality.
  let allowed = false
  if (card.faction === mainFaction) {
    allowed = true
  } else if (card.faction === 'neutral') {
    const neutralTypes = factionRule?.neutralTypes
    if (neutralTypes && !neutralTypes.includes(card.type)) {
      return reject(
        'card.neutral_unit_not_allowed',
        `${factionName(mainFaction)} decks may only include neutral non-unit cards (${card.name}).`,
      )
    }
    allowed = true
  } else if (rules.some((rule) => rule.extraCards?.some((a) => matchesAllowance(card, a)))) {
    allowed = true
  } else if (ally !== null && card.faction === ally) {
    if (card.loyalty !== 'common') {
      return reject(
        'card.loyal_other_faction',
        `${card.name} is a loyal ${factionName(card.faction)} card and can only be included in a ${factionName(card.faction)} deck.`,
      )
    }
    allowed = true
  }

  if (!allowed) {
    if (card.loyalty === 'loyal') {
      return reject(
        'card.loyal_other_faction',
        `${card.name} is a loyal ${factionName(card.faction)} card and can only be included in a ${factionName(card.faction)} deck.`,
      )
    }
    const related = rules
      .flatMap((rule) => rule.extraCards ?? [])
      .find((allowance) => allowance.factions.includes(card.faction))
    const detail = related
      ? ` ${related.description}`
      : ally === null
        ? ''
        : ` The allied faction is ${factionName(ally)}.`
    return reject(
      'card.faction_not_allowed',
      `${card.name} (${factionName(card.faction)}) cannot be included in a ${deckName}${warlordRule ? ` led by ${warlord.name}` : ''}.${detail}`,
    )
  }

  let maxCopies = Math.min(card.deckLimit, format.maxCopies)
  if (card.isPledge || card.type === 'synapse') maxCopies = 1
  for (const rule of rules) {
    const cap = rule.maxCopiesByType?.[card.type]
    if (cap !== undefined) maxCopies = Math.min(maxCopies, cap)
  }

  const warnings: Issue[] = []
  const ban = banIssue(card, format)
  if (ban) {
    if (ban.severity === 'error') return { ...reject(ban.code, ban.message), warnings }
    warnings.push(ban)
  }
  return { ok: true, maxCopies, warnings }
}

/** The ban issue for a card in this format, or null (decision 18: a warning in Apoka). */
export function banIssue(card: Pick<RulesCard, 'slug' | 'name'>, format: Format): Issue | null {
  if (format.banMode === 'ignore' || !format.banList.has(card.slug)) return null
  return {
    code: 'card.banned',
    severity: format.banMode === 'error' ? 'error' : 'warning',
    message:
      format.banMode === 'error'
        ? `${card.name} is banned in the ${format.name} format.`
        : `${card.name} is banned in the ${format.name} format: you may keep it in your deck, but it cannot be played.`,
    card: card.slug,
  }
}
