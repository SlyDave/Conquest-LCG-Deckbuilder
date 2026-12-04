import { FACTION_NAMES } from '../../shared/domain'
import type { DeckCard, DeckEntry, NormalisedDeck } from './decks'
import type { TtsCardData, TtsLookup } from './tts-lookup'

/**
 * Deck export formats. Each takes a `NormalisedDeck`; none of them reads the database.
 */

/** Sections in the order the old site wrote and read them. */
const SECTION_ORDER = ['signature', 'army', 'support', 'synapse', 'attachment', 'event'] as const

/** The 70-dash line between blocks of the old text format. */
export const LEGACY_SEPARATOR = '-'.repeat(70)

const SECTION_TITLES: Record<(typeof SECTION_ORDER)[number], string> = {
  signature: 'Signature Squad',
  army: 'Army',
  support: 'Support',
  synapse: 'Synapse',
  attachment: 'Attachment',
  event: 'Event',
}

function entriesIn(deck: NormalisedDeck, section: DeckEntry['section']): DeckEntry[] {
  return deck.entries.filter((e) => e.section === section)
}

/**
 * Whether a card starts the game set aside rather than shuffled into the deck: the warlord,
 * pledges, synapse units and cards with the Preparation keyword (all from card data).
 */
export function isSetAside(card: DeckCard): boolean {
  return (
    card.type === 'warlord' ||
    card.type === 'synapse' ||
    card.isPledge ||
    card.keywords.includes('preparation')
  )
}

/** Pledges lie sideways on the table, except signature ones (Grand Schemes). */
export function isHorizontal(card: DeckCard): boolean {
  return card.isPledge && card.loyalty !== 'signature'
}

/**
 * The old site's plain-text deck format, character for character as its deck builder
 * saved it: name, separator, warlord, "Faction (Ally)", optional pledge, separator, then
 * the Signature Squad, Army, Support, Synapse, Attachment, Event and (empty) Planet sections.
 */
export function toLegacyDeckText(deck: NormalisedDeck): string {
  const lines = (section: DeckEntry['section']) =>
    entriesIn(deck, section)
      .map((e) => `${e.quantity}x ${e.card.name}\n`)
      .join('')
  const pledge = entriesIn(deck, 'pledge')[0]
  const synapse = entriesIn(deck, 'synapse')[0]

  let text = deck.name
  text += `\n${LEGACY_SEPARATOR}\n`
  text += deck.warlord.name
  text += `\n${FACTION_NAMES[deck.faction]}`
  if (deck.allyFaction) text += ` (${FACTION_NAMES[deck.allyFaction]})`
  if (pledge) text += `\n${pledge.card.name}`
  text += `\n${LEGACY_SEPARATOR}\n`
  text += `${SECTION_TITLES.signature}\n\n${lines('signature')}`
  text += `${LEGACY_SEPARATOR}\n`
  text += `${SECTION_TITLES.army}\n\n${lines('army')}`
  text += `${LEGACY_SEPARATOR}\n`
  text += `${SECTION_TITLES.support}\n\n${lines('support')}`
  text += `${LEGACY_SEPARATOR}\n`
  text += `${SECTION_TITLES.synapse}\n\n`
  if (synapse) text += `1x ${synapse.card.name}`
  text += `\n${LEGACY_SEPARATOR}\n`
  text += `${SECTION_TITLES.attachment}\n\n${lines('attachment')}`
  text += `\n${LEGACY_SEPARATOR}\n`
  text += `${SECTION_TITLES.event}\n\n${lines('event')}`
  text += `\n${LEGACY_SEPARATOR}\n`
  text += 'Planet\n\n'
  return text
}

/** Default Tabletop Simulator data for a card the lookup lacks (as the old site used). */
export const TTS_FALLBACK: TtsCardData = {
  front:
    'https://steamusercontent-a.akamaihd.net/ugc/1656728123510442187/0B3B69362D3729BC3AEDEBE665D6DF9A9E0AB627/',
  back: 'https://steamusercontent-a.akamaihd.net/ugc/1656728123510442187/0B3B69362D3729BC3AEDEBE665D6DF9A9E0AB627/',
  cardId: -1,
  deckId: '-1',
  width: 1,
  height: 1,
  hidden: false,
  unique: false,
  desc: '',
}

export interface TabletopRow {
  card: DeckCard
  quantity: number
  /** Warlord and pledge rows head the list; every other row comes from a deck section. */
  role: 'warlord' | 'pledge' | 'card'
  setAside: boolean
  horizontal: boolean
  tts: TtsCardData
  /** Whether the lookup had data for the card (otherwise `tts` is the fallback). */
  known: boolean
}

/**
 * One row per distinct card, for spawning the deck in Tabletop Simulator: the warlord, the
 * pledge, then the Signature Squad, Army, Support, Synapse, Attachment and Event sections.
 */
export function toTabletopRows(deck: NormalisedDeck, lookup: TtsLookup): TabletopRow[] {
  const row = (card: DeckCard, quantity: number, role: TabletopRow['role']): TabletopRow => {
    const data = lookup.get(card.slug)
    return {
      card,
      quantity,
      role,
      setAside: role !== 'card' || isSetAside(card),
      horizontal: isHorizontal(card),
      tts: data ?? TTS_FALLBACK,
      known: data !== undefined,
    }
  }
  const pledge = entriesIn(deck, 'pledge')[0]
  return [
    row(deck.warlord, 1, 'warlord'),
    ...(pledge ? [row(pledge.card, 1, 'pledge')] : []),
    ...SECTION_ORDER.flatMap((section) =>
      entriesIn(deck, section).map((e) => row(e.card, e.quantity, 'card')),
    ),
  ]
}

/** OCTGN's type headings, in the order it lists them. */
const OCTGN_HEADINGS = ['Armies', 'Supports', 'Attachments', 'Events', 'Synapse'] as const

/**
 * A plain list in OCTGN's clipboard layout: the warlord, then every card (signature squad and
 * pledge included, since OCTGN decks hold every card) under its type heading.
 */
export function toOctgnText(deck: NormalisedDeck): string {
  const lines = ['Warlord', `1x ${deck.warlord.name}`]
  for (const title of OCTGN_HEADINGS) {
    const entries = deck.entries
      .filter((e) => sectionOfType(e) === title)
      .sort((a, b) => a.card.name.localeCompare(b.card.name, 'en'))
    if (entries.length === 0) continue
    lines.push('', title, ...entries.map((e) => `${e.quantity}x ${e.card.name}`))
  }
  return `${lines.join('\n')}\n`
}

/** Every card (signature ones too) sits under the heading of its type; pledges under Supports. */
function sectionOfType(entry: DeckEntry): string {
  if (entry.card.isPledge) return 'Supports'
  switch (entry.card.type) {
    case 'army':
      return 'Armies'
    case 'support':
      return 'Supports'
    case 'attachment':
      return 'Attachments'
    case 'event':
      return 'Events'
    case 'synapse':
      return 'Synapse'
    default:
      return ''
  }
}

interface TtsCardObject {
  Name: 'CardCustom'
  Nickname: string
  Description: string
  CardID: number
  Hands: boolean
  SidewaysCard: boolean
  CustomDeck: Record<string, TtsCustomDeck>
  Transform: TtsTransform
}

interface TtsCustomDeck {
  FaceURL: string
  BackURL: string
  NumWidth: number
  NumHeight: number
  BackIsHidden: boolean
  UniqueBack: boolean
}

interface TtsTransform {
  posX: number
  posY: number
  posZ: number
  rotX: number
  rotY: number
  rotZ: number
  scaleX: number
  scaleY: number
  scaleZ: number
}

const transform = (posX: number, rotY = 180): TtsTransform => ({
  posX,
  posY: 1,
  posZ: 0,
  rotX: 0,
  rotY,
  rotZ: 0,
  scaleX: 1,
  scaleY: 1,
  scaleZ: 1,
})

/**
 * A Tabletop Simulator saved object: the warlord, pledge and synapse laid out apart, and the
 * rest (signature squad included) in one deck named after the deck. TTS can load it from
 * Saved Objects, and the TTS importer reads it back.
 */
export function toTtsSave(deck: NormalisedDeck, lookup: TtsLookup) {
  const rows = toTabletopRows(deck, lookup)
  const card = (row: TabletopRow, posX: number): TtsCardObject => {
    const deckId = row.tts.deckId
    return {
      Name: 'CardCustom',
      Nickname: legacyNicknameOf(row.card.name),
      Description: typeof row.tts.desc === 'string' ? row.tts.desc : '',
      CardID: row.tts.cardId,
      Hands: true,
      SidewaysCard: row.horizontal,
      CustomDeck: {
        [deckId]: {
          FaceURL: row.tts.front,
          BackURL: row.tts.back,
          NumWidth: row.tts.width,
          NumHeight: row.tts.height,
          BackIsHidden: true,
          UniqueBack: false,
        },
      },
      Transform: transform(posX, row.horizontal ? 270 : 180),
    }
  }
  const apart = rows.filter((r) => r.role !== 'card' || r.card.type === 'synapse')
  const inDeck = rows.filter((r) => !apart.includes(r))
  const contained = inDeck.flatMap((row) =>
    Array.from({ length: row.quantity }, () => card(row, 0)),
  )
  const customDeck: Record<string, TtsCustomDeck> = {}
  for (const object of contained) Object.assign(customDeck, object.CustomDeck)
  return {
    SaveName: deck.name,
    ObjectStates: [
      ...apart.map((row, i) => card(row, -3 * (i + 1))),
      {
        Name: 'DeckCustom',
        Nickname: deck.name,
        Description: '',
        DeckIDs: contained.map((c) => c.CardID),
        CustomDeck: customDeck,
        Transform: transform(3),
        ContainedObjects: contained,
      },
    ],
  }
}

/** TTS object names: quotes, colons and accents removed (as the old site and add-on did). */
function legacyNicknameOf(name: string): string {
  return name.replaceAll('"', '').replaceAll('Ω', 'Omega').replaceAll(':', '').replaceAll('é', 'e')
}
