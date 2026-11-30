/**
 * The Alignment wheel and the single allowed-allies function (decision 8), used by the ally
 * dropdown, the card filter, the importers and save validation.
 */
import { ALIGNMENT_WHEEL, FACTION_RULES, WARLORD_RULES } from './warlordRules'
import type { Faction, RulesCard } from './types'

export { ALIGNMENT_WHEEL }
export type WheelFaction = (typeof ALIGNMENT_WHEEL)[number]

export function isWheelFaction(faction: string): faction is WheelFaction {
  return (ALIGNMENT_WHEEL as readonly string[]).includes(faction)
}

/** The two neighbours of a faction on the wheel; none for Tyranids, Necrons and Neutral. */
export function wheelNeighbours(faction: Faction): Faction[] {
  const index = (ALIGNMENT_WHEEL as readonly string[]).indexOf(faction)
  if (index === -1) return []
  const size = ALIGNMENT_WHEEL.length
  return [ALIGNMENT_WHEEL[(index + size - 1) % size]!, ALIGNMENT_WHEEL[(index + 1) % size]!]
}

/** The factions this warlord may choose as an ally, in wheel order. Empty when it cannot ally. */
export function allowedAllies(warlord: Pick<RulesCard, 'slug' | 'faction'>): Faction[] {
  const rule = WARLORD_RULES[warlord.slug]
  const factionRule = FACTION_RULES[warlord.faction]
  let allies: readonly Faction[]
  if (rule?.allies) allies = rule.allies
  else if (rule?.alliesAsIf) allies = wheelNeighbours(rule.alliesAsIf)
  else if (factionRule?.allies) allies = factionRule.allies
  else allies = wheelNeighbours(warlord.faction)
  const set = new Set(allies.filter((faction) => faction !== warlord.faction))
  return ALIGNMENT_WHEEL.filter((faction) => set.has(faction))
}

export function isAllowedAlly(
  warlord: Pick<RulesCard, 'slug' | 'faction'>,
  ally: Faction | null,
): boolean {
  return ally === null || allowedAllies(warlord).includes(ally)
}
