/**
 * What each card keyword means, for tooltips. One or two sentences each, in British English,
 * paraphrased from the rules rather than quoted. `{X}` stands for the keyword's value and is
 * replaced with the card's own number where there is one.
 *
 * Sources:
 * - FFG keywords: the Warhammer 40,000: Conquest Rules Reference (glossary entries), as
 *   summarised in Universal Head's rules summary (orderofgamers.com, W40KConquest_v1.pdf) and
 *   the FFG FAQ 1.0 (9 March 2015), plus the reminder text printed on the cards.
 * - Deep Strike: the reminder text on 8th Company Assault Squad, the FFG preview of the
 *   Unforgiven pack (25 March 2016) and the Rules Reference text quoted on the FFG forum
 *   ("Necrons and Deep Strike", June 2016).
 * - Ability labels (Bloodthirst, Goes Fasta!, Hive Mind, Unstoppable): the effect is printed on
 *   each card; the shared condition below is the one every card in the data repeats.
 * - Apoka keywords: Team Apoka's own previews in the "Addicted to Cards: The LCG" column on
 *   aeither.net ("Slow and Steady" for Lumbering, "Bloody Vengeance" for Retaliate, "Promises
 *   of Power" for Preparation) and the legacy site's TTS export, which sets Preparation cards
 *   aside (conquestdb/api/views.py). No published wording for Sweep was found.
 */
import { keywordLabel } from './card-meta'

/** Where a keyword comes from: printed by FFG (Apoka reuses these too) or Apoka only. */
export type KeywordOrigin = 'ffg' | 'apoka'

export interface KeywordEntry {
  origin: KeywordOrigin
  /** Whether the keyword takes a value, e.g. Deep Strike (2). */
  valued?: boolean
  /** The explanation, with `{X}` for the value. */
  text: string
}

export const KEYWORD_GLOSSARY: Readonly<Record<string, KeywordEntry>> = {
  ambush: {
    origin: 'ffg',
    text: 'You may deploy this card from your hand during the combat phase, as an action, paying its cost and following the normal deployment rules.',
  },
  'area-effect': {
    origin: 'ffg',
    valued: true,
    text: 'When this unit attacks, it may instead deal {X} damage to each enemy unit at its planet. That damage is dealt by a card effect rather than by the attack, and the attack then ends.',
  },
  armorbane: {
    origin: 'ffg',
    text: 'While this unit is attacking, your opponent cannot use shield cards to prevent its damage.',
  },
  bloodthirst: {
    origin: 'ffg',
    text: 'A Khorne ability. The effect printed after “Bloodthirst” applies only during a combat round in which one or more units have been destroyed at this unit’s planet.',
  },
  brutal: {
    origin: 'ffg',
    text: 'This unit gets +1 ATK for each damage on it.',
  },
  'deep-strike': {
    origin: 'ffg',
    valued: true,
    text: 'In the deploy phase you may place this card facedown in reserve at a planet for 1 resource instead of deploying it. When a battle begins there, you may pay its Deep Strike value ({X}) to turn it faceup so it joins the fight. Events with Deep Strike can only be played this way.',
  },
  flying: {
    origin: 'ffg',
    text: 'Damage from attacks by units without Flying is halved (rounding up) before it is assigned to this unit.',
  },
  'goes-fasta': {
    origin: 'ffg',
    text: 'An Orks ability. The effect printed after “Goes Fasta!” applies while your opponent has the initiative.',
  },
  'hive-mind': {
    origin: 'ffg',
    text: 'A Tyranids ability that strengthens your Termagant tokens: the effect printed after “Hive Mind” applies to each Termagant token you control at this unit’s planet.',
  },
  limited: {
    origin: 'ffg',
    text: 'Each player may deploy or play only one Limited card per round. Cards put into play by other card effects do not count.',
  },
  lumbering: {
    origin: 'apoka',
    text: 'A drawback on powerful units: when a battle begins at this unit’s planet, it exhausts.',
  },
  mobile: {
    origin: 'ffg',
    text: 'When the combat phase begins, this unit may move to an adjacent faceup planet. The player with the initiative moves their Mobile units first.',
  },
  'no-attachments': {
    origin: 'ffg',
    text: 'This card cannot have any attachments.',
  },
  'no-wargear-attachments': {
    origin: 'ffg',
    text: 'This card cannot have attachments with the Wargear trait. Other attachments are allowed.',
  },
  preparation: {
    origin: 'apoka',
    text: 'This card starts the game set aside facedown beside your deck. Draw one fewer card in your starting hand for each, then reveal them and add them to your hand. They still count towards your deck size.',
  },
  ranged: {
    origin: 'ffg',
    text: 'This unit may attack in the ranged skirmish at the start of the first combat round of each battle it takes part in.',
  },
  retaliate: {
    origin: 'apoka',
    valued: true,
    text: 'When this unit would be dealt damage, it strikes back first, dealing {X} damage before it takes the hit. Retaliate from more than one source adds up.',
  },
  sweep: {
    origin: 'apoka',
    valued: true,
    text: 'An Apoka combat keyword: the higher the value ({X}), the stronger it is. The cards carry no reminder text for it, so see the Apoka rules for the exact wording.',
  },
  unstoppable: {
    origin: 'ffg',
    text: 'The first time this unit is assigned damage each round (each turn, on some Apoka cards), prevent 1 of that damage; the card says what else happens.',
  },
}

/** The glossary entry for a keyword slug, or null when there is none. */
export function keywordEntry(keyword: string): KeywordEntry | null {
  return KEYWORD_GLOSSARY[keyword] ?? null
}

/**
 * The tooltip for a keyword: "Sweep (2): …" with the card's value, or "Sweep (X): …" when
 * there is no value (filters). Null for a keyword with no entry.
 */
export function keywordHelp(keyword: string, value?: number | null): string | null {
  const entry = keywordEntry(keyword)
  if (!entry) return null
  const hasValue = value !== null && value !== undefined
  const label = entry.valued
    ? `${keywordLabel(keyword)} (${hasValue ? value : 'X'})`
    : keywordLabel(keyword)
  const text = entry.text.replaceAll('{X}', hasValue ? String(value) : 'X')
  const origin = entry.origin === 'apoka' ? ' (Apoka keyword.)' : ''
  return `${label}: ${text}${origin}`
}

/**
 * Traits with a rule or well-known card that refers to them, beyond ordinary card text. Each
 * one is checked against the card data by the tests.
 */
export const TRAIT_NOTES: Readonly<Record<string, string>> = {
  Vehicle:
    'Gorzod’s Orks decks may include common Vehicle army units from Astra Militarum and Space Marines.',
  Elite: 'Many effects can only target non-Elite units.',
  Wargear: 'Units with No Wargear Attachments cannot take Wargear attachments.',
  Termagant: 'Tyranids Hive Mind abilities strengthen Termagant tokens.',
  Kroot: 'T’au cards such as Behind Enemy Lines deploy Kroot units.',
  Cultist: 'Many Chaos cards sacrifice Cultist units for an effect.',
  Ecclesiarchy:
    'The Apoka pledge Holy Crusade requires every other non-signature card to be Ecclesiarchy.',
  Pledge: 'Marks an Apoka pledge: a deck may include at most one, set aside at the start.',
}

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many)
const number = new Intl.NumberFormat('en-GB')

/**
 * The tooltip for a trait. Traits have no rules of their own, so this says so and adds how many
 * cards share it (`total`) and how many name it in their text (`mentions`), when known.
 */
export function traitHelp(trait: string, counts: { total?: number; mentions?: number } = {}) {
  const parts = [
    `${trait}: a trait. Traits have no effect on their own, but other cards refer to them.`,
  ]
  const { total, mentions } = counts
  if (total !== undefined && total > 0) {
    parts.push(
      `${number.format(total)} ${plural(total, 'card has', 'cards have')} it${
        mentions
          ? `, and ${number.format(mentions)} ${plural(mentions, 'names', 'name')} it in their text`
          : ''
      }.`,
    )
  } else if (mentions) {
    parts.push(`${number.format(mentions)} ${plural(mentions, 'card names', 'cards name')} it.`)
  }
  const note = TRAIT_NOTES[trait]
  if (note) parts.push(note)
  return parts.join(' ')
}

/** A trait's catalogue counts, from the card facets, for `traitHelp`. */
export type TraitCounts = ReadonlyMap<string, { total: number; mentions?: number }>
