/**
 * Data-driven deck-construction exceptions. Every warlord, faction or pledge whose card text changes
 * how a deck is built has one entry here, quoting that text, so the engine itself has no
 * per-card branches.
 */
import type { CardType, Faction, Loyalty } from './types'

/** The seven factions of the Alignment wheel, in wheel order (legacy `alignment_wheel`). */
export const ALIGNMENT_WHEEL = [
  'astra-militarum',
  'space-marines',
  'tau',
  'eldar',
  'dark-eldar',
  'chaos',
  'orks',
] as const satisfies readonly Faction[]

/** Extra non-faction cards a deck may include. A card must match every listed field. */
export interface CardAllowance {
  factions: readonly Faction[]
  types: readonly CardType[]
  loyalties: readonly Loyalty[]
  /** The card must carry this trait. */
  requiredTrait?: string
  /** Shown in the rejection message for other cards of these factions. */
  description: string
}

/** Cards a deck may not include even though they would otherwise be legal. */
export interface CardRestriction {
  factions?: readonly Faction[]
  types?: readonly CardType[]
  trait?: string
  description: string
}

export interface ConstructionRule {
  /** The printed text this rule implements. */
  cardText: string
  /** Replaces the wheel neighbours as the allowed allies. An empty list means no ally. */
  allies?: readonly Faction[]
  /** Choose allies as if the warlord were this faction. */
  alliesAsIf?: Faction
  extraCards?: readonly CardAllowance[]
  forbiddenCards?: readonly CardRestriction[]
  /** Per-type copy caps that override the normal limit (signature squad still exempt). */
  maxCopiesByType?: Partial<Record<CardType, number>>
  /** `false` when the deck may not include a pledge in the pledge slot. */
  pledgeAllowed?: boolean
}

export const WARLORD_RULES: Readonly<Record<string, ConstructionRule>> = {
  // FFG, Decree of Ruin.
  'commander-starblaze': {
    cardText:
      'You may include common Astra Militarum cards in your deck, but cannot include other cards from a non-Tau faction.',
    allies: ['astra-militarum'],
  },
  // Apoka, Herald of the Plague God.
  'farseer-tadheris': {
    cardText: 'You choose your allied faction as if you were Astra Militarum.',
    alliesAsIf: 'astra-militarum',
  },
  // FFG, Deadly Salvage. Decisions 10 and 11: no ally; army units with the Vehicle trait only.
  gorzod: {
    cardText:
      'You may include common Vehicle units from both the Astra Militarum and Space Marines factions, but cannot include other cards from a non-Orks faction.',
    allies: [],
    extraCards: [
      {
        factions: ['astra-militarum', 'space-marines'],
        types: ['army'],
        loyalties: ['common'],
        requiredTrait: 'Vehicle',
        description:
          'Gorzod may only include common Vehicle army units from Astra Militarum and Space Marines.',
      },
    ],
  },
  // Apoka, Last Stand. Decisions 12, 13 and 14. The clarification confirms the one-copy limit
  // covers every event, own-faction and neutral included; non-events follow the normal rules.
  'kariaq-dreadking': {
    cardText:
      'You can include common and loyal events from any faction on the Alignment wheel but can only have one copy of any event.',
    extraCards: [
      {
        factions: ALIGNMENT_WHEEL,
        types: ['event'],
        loyalties: ['common', 'loyal'],
        description:
          'Kariaq Dreadking may include common and loyal events from the Alignment wheel factions only.',
      },
    ],
    maxCopiesByType: { event: 1 },
    pledgeAllowed: false,
  },
  // Apoka, The Laughing God.
  yvraine: {
    cardText: 'You cannot include Chaos Elite units in your deck.',
    forbiddenCards: [
      {
        factions: ['chaos'],
        types: ['army'],
        trait: 'Elite',
        description: 'Yvraine cannot include Chaos Elite units.',
      },
    ],
  },
}

export interface FactionRule extends ConstructionRule {
  /** Neutral card types the faction may include; all types when omitted. */
  neutralTypes?: readonly CardType[]
  /** Exactly one synapse unit is required, outside the deck count. */
  requiresSynapse?: boolean
}

export const FACTION_RULES: Readonly<Partial<Record<Faction, FactionRule>>> = {
  // The Great Devourer: no allied faction; "neutral non-unit cards"; one synapse unit outside the 50.
  tyranids: {
    cardText:
      'Tyranids decks cannot include an allied faction, may include neutral non-unit cards, and must include exactly one synapse unit.',
    allies: [],
    neutralTypes: ['attachment', 'event', 'support'],
    requiresSynapse: true,
  },
  // Legions of Death: no allied faction; common army units from the Alignment wheel factions;
  // "Neutral cards of any type may be used in a Necrons deck".
  necrons: {
    cardText:
      'Necrons decks cannot include an allied faction, but may include common army units from any Alignment wheel faction and neutral cards of any type.',
    allies: [],
    extraCards: [
      {
        factions: ALIGNMENT_WHEEL,
        types: ['army'],
        loyalties: ['common'],
        description: 'Necrons may only include common army units from other factions.',
      },
    ],
  },
}

export interface PledgeRule {
  cardText: string
  /** Every other non-signature card in the deck must carry this trait. */
  requiredTraitForOthers?: string
}

export const PLEDGE_RULES: Readonly<Record<string, PledgeRule>> = {
  // Apoka, For the Enclaves. Decision 15.
  'holy-crusade': {
    cardText: 'Each other non-signature card in your deck must be Ecclesiarchy.',
    requiredTraitForOthers: 'Ecclesiarchy',
  },
}
