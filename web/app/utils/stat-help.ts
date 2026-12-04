/**
 * Plain-English explanations of card and planet statistics and icons, for tooltips. Kept short:
 * one or two sentences each, in British English.
 */
import type { Loyalty } from '#shared/domain'

export type StatHelpKey =
  | 'cost'
  | 'command'
  | 'attack'
  | 'health'
  | 'shield'
  | 'bloodiedAttack'
  | 'bloodiedHealth'
  | 'startingHand'
  | 'startingResources'
  | 'unique'
  | 'pledge'
  | 'deckLimit'
  | 'traits'
  | 'keywords'
  | 'planetResources'
  | 'planetCards'
  | 'material'
  | 'technology'
  | 'strongpoint'

export const STAT_HELP: Record<StatHelpKey, string> = {
  cost: 'Cost: the resources you must spend to play this card from your hand.',
  command:
    'Command icons: in the command phase, the player with the most command icons among their units at a planet wins that planet’s command struggle and takes its resources and cards.',
  attack: 'Attack: the damage this unit deals each time it attacks in combat.',
  health: 'Hit points: the damage this unit can take. It is destroyed once its damage equals this.',
  shield:
    'Shield icons: when one of your units is assigned damage, you may discard this card from your hand to prevent one damage per shield icon.',
  bloodiedAttack:
    'Bloodied attack: your warlord’s attack after it has been bloodied (flipped to its bloodied side instead of being destroyed the first time).',
  bloodiedHealth:
    'Bloodied hit points: your warlord’s hit points on its bloodied side. Destroying a bloodied warlord wins the game.',
  startingHand:
    'Starting hand: how many cards you draw at the start of the game with this warlord.',
  startingResources: 'Starting resources: how many resources you start the game with.',
  unique: 'Unique: you may have only one copy of this card in play at a time.',
  pledge:
    'Pledge: an Apoka card type. A deck may include at most one pledge, which shapes how the deck is built and played.',
  deckLimit: 'Deck limit: the most copies of this card a deck may include.',
  traits:
    'Traits: descriptive keywords (in italics on the card) that other cards refer to, such as “Ultramarines” or “Vehicle”. Select one to see every card with it.',
  keywords:
    'Keywords: rules shorthand printed on the card, such as Armorbane or Deep Strike. Select one to see every card with it.',
  planetResources:
    'Resources: what the winner of the command struggle at this planet gains each round.',
  planetCards: 'Cards: how many cards the winner of the command struggle at this planet draws.',
  material:
    'Material icon: some cards care about the planet icons you have captured. Capture three planets sharing an icon to win.',
  technology:
    'Technology icon: some cards care about the planet icons you have captured. Capture three planets sharing an icon to win.',
  strongpoint:
    'Strongpoint icon: some cards care about the planet icons you have captured. Capture three planets sharing an icon to win.',
}

/** What a card's loyalty means for deck-building. */
export const LOYALTY_HELP: Record<Loyalty, string> = {
  common: 'Common: may be included as an ally card, as well as in a deck of its own faction.',
  loyal:
    'Loyal: may be included only in a deck whose warlord is of this faction, never as an ally card.',
  signature:
    'Signature: part of a warlord’s signature squad. It comes with that warlord and cannot be added to any other deck.',
}

/** What a faction chip means on a card. */
export function factionHelp(name: string): string {
  return `Faction: ${name}. A deck takes cards from its warlord’s faction plus one allied faction next to it on the alignment wheel (some factions have their own rules).`
}

/** Tooltip styling for explanations: wraps long text instead of truncating it. */
export const TOOLTIP_UI = {
  content: 'max-w-72 h-auto py-1.5',
  text: 'whitespace-normal leading-snug',
} as const
