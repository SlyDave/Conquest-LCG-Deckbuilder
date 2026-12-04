/**
 * Deck importers: the old site's four converters (ConquestDB text, CardgameDB, OCTGN, Tabletop
 * Simulator), ported from `conquestdb/decks/views.py` with its bugs fixed:
 *
 * - names are resolved whole (exact name, then a normalised name or slug, then the old card code,
 *   then a table of known misspellings), never by blind substring replacement, so “Repent!”,
 *   “The Siege Masters” and “Evangelizing Ships” survive;
 * - pledges go to the pledge slot wherever they are listed (decision 4), and signature cards such
 *   as Grand Schemes never do (decision 14);
 * - the synapse is read from the list instead of being replaced by Stalking Lictor (decision 6);
 * - the ally is inferred with the shared allowed-allies rule, so Farseer Tadheris gets Space
 *   Marines or Orks (decision 9);
 * - copy counts may have more than one digit.
 */
import type { ImportedDeck } from '../../shared/api/decks'
import { FACTION_NAMES, FACTIONS, type Faction } from '../../shared/domain'
import {
  allowedAllies,
  requiresSynapse,
  signatureSquadOf,
  validateDeck,
  type FormatSlug,
} from '../../shared/rules'
import type { RulesData, ServerCard } from './rules-data'

export type ImportFormat = 'conquestdb' | 'cardgamedb' | 'octgn' | 'tts'

export interface ParsedLine {
  name: string
  quantity: number
}

/** What a parser read, before any card is looked up. */
export interface ParsedDeck {
  name: string | null
  warlord: string | null
  /** The old text format's “Main (Ally)” line. */
  factionLine: string | null
  pledge: string | null
  lines: ParsedLine[]
  /** Card names that only count if they are a warlord, pledge or synapse (loose TTS objects). */
  looseCards: string[]
}

export class ImportError extends Error {}

// ---------------------------------------------------------------------------
// Name resolution
// ---------------------------------------------------------------------------

/** Lower-case, accent-free, punctuation-free key: “"Subject: Ω-X62113"” → `subject-omega-x62113`. */
export function nameKey(name: string): string {
  return name
    .replace(/Ω/g, 'omega')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/['’‘"“”`]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

/**
 * Misspellings the old converters corrected (`convert_common_mistakes*`), as whole names.
 * Entries that normalise to the right name anyway (case, accents, quotes) are not needed.
 */
export const LEGACY_ALIASES: Readonly<Record<string, string>> = {
  'Genestealer Harvester': 'Genestealer Harvesters',
  'Tower of Worhship': 'Tower of Worship',
  "'Subject O-X62113'": '"Subject: Ω-X62113"',
  'Subject O-X62113': '"Subject: Ω-X62113"',
  'Reclusian Templars': 'Reclusiam Templars',
  'Order of Our Martyred Lady': 'Order of the Crimson Oath',
  'Exalting Celestians': 'Exalted Celestians',
  'Evangelizing Ship': 'Evangelizing Ships',
  'Siege Masters': 'The Siege Masters',
  'Command Bravestorm': 'Commander Bravestorm',
  'Adraci-strain Broodlord': 'Ardaci-strain Broodlord',
  "Agnok's Shadow": "Agnok's Shadows",
  'Strangleweb Termagants': 'Strangleweb Termagant',
  'Kommando Kunning': 'Kommando Cunning',
  "Kwik' Konstrukshun": "Kwik' Konstruckshun",
  'Flickering Holofield': 'Flickering Holosuit',
  'Captain Cato Sigcarius': 'Captain Cato Sicarius',
  'Ardent Auxilliaries': 'Ardent Auxiliaries',
  'Daring Assult Squad': 'Daring Assault Squad',
  'Imperial Fist Siege Force': 'Imperial Fists Siege Force',
  'Rightous Initiate': 'Righteous Initiate',
  'Imperial Fist Devastators': 'Imperial Fists Devastators',
  'Sword Brethren Deadnought': 'Sword Brethren Dreadnought',
  'Knight Paladin Valoris': 'Knight Paladin Voris',
  'Wrathful Dreadnaught': 'Wrathful Dreadnought',
  'Herald of the WAAAGH!': 'Herald of the WAAGH!',
  'Impuslive Loota': 'Impulsive Loota',
  'Big Mek Kagdrak Warlord Cards': 'Big Mek Kagdrak',
  'Ghosts of Cegorath': 'Ghosts of Cegorach',
}

export class CardResolver {
  private readonly byName = new Map<string, ServerCard>()
  private readonly byKey = new Map<string, ServerCard>()
  private readonly byCode = new Map<string, ServerCard>()
  private readonly aliases = new Map<string, string>()

  constructor(cards: readonly ServerCard[]) {
    for (const card of cards) {
      this.byName.set(card.name, card)
      this.byKey.set(nameKey(card.name), card)
      this.byKey.set(card.slug, card)
      if (card.legacyCode) this.byCode.set(card.legacyCode.toLowerCase(), card)
    }
    for (const [wrong, right] of Object.entries(LEGACY_ALIASES)) {
      this.aliases.set(nameKey(wrong), nameKey(right))
    }
  }

  resolve(raw: string): ServerCard | undefined {
    const name = raw.replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim()
    if (!name) return undefined
    const found = this.lookup(name)
    if (found) return found
    // Set names and errata markers in brackets, e.g. “Doom (Core Set)” or “Doom (Errata)”.
    const bare = name.replace(/\s*\([^)]*\)\s*$/, '').trim()
    return bare && bare !== name ? this.lookup(bare) : undefined
  }

  private lookup(name: string): ServerCard | undefined {
    const key = nameKey(name)
    return (
      this.byName.get(name) ??
      this.byKey.get(key) ??
      this.byCode.get(name.toLowerCase()) ??
      this.byCode.get(name.replace(/ /g, '_').toLowerCase()) ??
      this.byKey.get(this.aliases.get(key) ?? '')
    )
  }
}

// ---------------------------------------------------------------------------
// Parsers
// ---------------------------------------------------------------------------

const CARD_LINE = /^(\d{1,3})\s*[xX×]?\s+(.+?)\s*$/
const SEPARATOR = /^\s*-{10,}\s*$/

function emptyDeck(): ParsedDeck {
  return { name: null, warlord: null, factionLine: null, pledge: null, lines: [], looseCards: [] }
}

/** The old site's own text format (what the Iridial endpoint and the text export produce). */
export function parseConquestDbText(text: string): ParsedDeck {
  const deck = emptyDeck()
  const blocks: string[][] = [[]]
  for (const raw of text.replace(/\r\n?/g, '\n').split('\n')) {
    if (SEPARATOR.test(raw)) blocks.push([])
    else if (raw.trim()) blocks.at(-1)!.push(raw.trim())
  }
  if (blocks.length < 3) throw new ImportError('This does not look like a ConquestDB deck list.')
  deck.name = blocks[0]![0] ?? null
  const [warlord, factionLine, pledge] = blocks[1]!
  deck.warlord = warlord ?? null
  deck.factionLine = factionLine ?? null
  deck.pledge = pledge ?? null
  for (const block of blocks.slice(2)) {
    const [title, ...rest] = block
    if (!title || /^planets?$/i.test(title)) continue
    for (const line of CARD_LINE.test(title) ? block : rest) {
      const match = CARD_LINE.exec(line)
      if (match) deck.lines.push({ quantity: Number(match[1]), name: match[2]! })
    }
  }
  return deck
}

const HEADER =
  /^(warlords?|army|army units?|armies|units?|events?|supports?|attachments?|synapses?|synapse units?|pledges?|planets?|signature squad|deck|total|cards?)\b[^:]*:?\s*(\(\d+\))?\s*:?$/i

/**
 * CardgameDB and OCTGN text lists: section headings (“Army Units (22):”, “Armies”) and
 * “3x Card Name (Pack)” lines; the warlord is the card that turns out to be a warlord.
 */
export function parseCardList(text: string): ParsedDeck {
  const deck = emptyDeck()
  const lines = text
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((l) => l.trim())
  for (const line of lines) {
    if (!line || /^warhammer 40k conquest/i.test(line)) continue
    const warlord = /^warlord\s*:\s*(.+)$/i.exec(line)
    if (warlord) {
      const inner = CARD_LINE.exec(warlord[1]!)
      deck.warlord = inner ? inner[2]! : warlord[1]!.trim()
      continue
    }
    const card = CARD_LINE.exec(line)
    if (card) {
      deck.lines.push({ quantity: Number(card[1]), name: card[2]! })
      continue
    }
    if (HEADER.test(line) || line.endsWith(':')) continue
    if (deck.name === null && deck.lines.length === 0 && deck.warlord === null) deck.name = line
  }
  return deck
}

function decodeXml(text: string): string {
  return text
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&amp;/g, '&')
}

/** OCTGN: an `.o8d` XML deck, or the plain list OCTGN copies to the clipboard. */
export function parseOctgn(text: string): ParsedDeck {
  if (!/<card\b/i.test(text)) return parseCardList(text)
  const deck = emptyDeck()
  const cardPattern = /<card\b([^>]*)>([\s\S]*?)<\/card>/gi
  for (const match of text.matchAll(cardPattern)) {
    const qty = /\bqty\s*=\s*["'](\d+)["']/i.exec(match[1]!)
    deck.lines.push({ quantity: qty ? Number(qty[1]) : 1, name: decodeXml(match[2]!.trim()) })
  }
  return deck
}

interface TtsObject {
  Name?: unknown
  Nickname?: unknown
  ContainedObjects?: unknown
}

/**
 * A Tabletop Simulator saved object (`ObjectStates`). Cards inside decks and bags count; loose
 * cards on the table count only when they are the warlord, a pledge or a synapse, as before.
 */
export function parseTts(text: string): ParsedDeck {
  let json: unknown
  try {
    json = JSON.parse(text)
  } catch {
    throw new ImportError('This is not valid Tabletop Simulator JSON.')
  }
  const states = (json as { ObjectStates?: unknown })?.ObjectStates
  if (!Array.isArray(states)) {
    throw new ImportError('The Tabletop Simulator data has no ObjectStates.')
  }
  const deck = emptyDeck()
  const counts = new Map<string, number>()
  const walk = (objects: readonly TtsObject[], nested: boolean) => {
    for (const object of objects) {
      if (!object || typeof object !== 'object') continue
      const nickname = typeof object.Nickname === 'string' ? object.Nickname.trim() : ''
      if (Array.isArray(object.ContainedObjects)) {
        if (!nested && nickname && deck.name === null) deck.name = nickname
        walk(object.ContainedObjects as TtsObject[], true)
      } else if (nickname) {
        if (nested) counts.set(nickname, (counts.get(nickname) ?? 0) + 1)
        else deck.looseCards.push(nickname)
      }
    }
  }
  walk(states as TtsObject[], false)
  deck.lines = [...counts].map(([name, quantity]) => ({ name, quantity }))
  return deck
}

export function parseDeckText(format: ImportFormat, text: string): ParsedDeck {
  switch (format) {
    case 'conquestdb':
      return parseConquestDbText(text)
    case 'cardgamedb':
      return parseCardList(text)
    case 'octgn':
      return parseOctgn(text)
    case 'tts':
      return parseTts(text)
  }
}

// ---------------------------------------------------------------------------
// Assembly
// ---------------------------------------------------------------------------

const FACTION_BY_NAME = new Map<string, Faction>(
  FACTIONS.map((f) => [nameKey(FACTION_NAMES[f]), f] as const),
)

function factionFromName(name: string): Faction | undefined {
  return FACTION_BY_NAME.get(nameKey(name))
}

const DEFAULT_NAME = 'Imported deck'

/** Turns a parsed list into a deck draft, validated, with unresolved names and notes. */
export function assembleImport(
  parsed: ParsedDeck,
  data: RulesData,
  formatSlug: FormatSlug,
): ImportedDeck {
  const resolver = new CardResolver(data.cards)
  const notes: string[] = []
  const unresolved: { name: string; quantity: number }[] = []

  // The warlord: named in its own place, or the first warlord among the cards.
  let warlord: ServerCard | undefined
  if (parsed.warlord) {
    warlord = resolver.resolve(parsed.warlord)
    if (!warlord) unresolved.push({ name: parsed.warlord, quantity: 1 })
    else if (warlord.type !== 'warlord') {
      notes.push(`${warlord.name} is not a warlord.`)
      warlord = undefined
    }
  }
  const resolvedLines = parsed.lines.map((line) => ({ line, card: resolver.resolve(line.name) }))
  const loose = parsed.looseCards.flatMap((name) => {
    const card = resolver.resolve(name)
    return card ? [card] : []
  })
  if (!warlord) {
    warlord =
      resolvedLines.find((r) => r.card?.type === 'warlord')?.card ??
      loose.find((c) => c.type === 'warlord')
  }
  if (!warlord) notes.push('No warlord was found; choose one before saving.')

  const squad = new Set(warlord ? signatureSquadOf(warlord).map((e) => e.slug) : [])
  let pledge: ServerCard | undefined
  let synapse: ServerCard | undefined
  const main = new Map<string, number>()
  const addMain = (card: ServerCard, quantity: number) =>
    main.set(card.slug, (main.get(card.slug) ?? 0) + quantity)

  const place = (card: ServerCard, quantity: number) => {
    if (card.slug === warlord?.slug) return
    if (squad.has(card.slug)) return // The squad always comes from the warlord.
    if (card.type === 'warlord') {
      notes.push(`Left out ${card.name}: a deck has one warlord.`)
      return
    }
    if (card.isPledge && card.loyalty !== 'signature') {
      if (!pledge) {
        pledge = card
        if (quantity > 1) notes.push(`Kept one copy of the pledge ${card.name}.`)
        return
      }
      if (pledge.slug === card.slug) return
    }
    if (card.type === 'synapse') {
      if (!synapse) {
        synapse = card
        if (quantity > 1) notes.push(`Kept one copy of the synapse ${card.name}.`)
        return
      }
      if (synapse.slug === card.slug) return
    }
    addMain(card, quantity)
  }

  if (parsed.pledge) {
    const card = resolver.resolve(parsed.pledge)
    if (!card) unresolved.push({ name: parsed.pledge, quantity: 1 })
    else place(card, 1)
  }
  for (const card of loose) {
    if (card.isPledge || card.type === 'synapse') place(card, 1)
  }
  for (const { line, card } of resolvedLines) {
    if (!card) unresolved.push(line)
    else place(card, line.quantity)
  }

  // The ally: as declared in the text format, otherwise inferred from the cards.
  let allyFaction: Faction | null = null
  const declared = /\(([^)]+)\)\s*$/.exec(parsed.factionLine ?? '')
  if (declared) {
    allyFaction = factionFromName(declared[1]!) ?? null
    if (!allyFaction) notes.push(`Unknown allied faction “${declared[1]}”.`)
  } else if (warlord) {
    const allies = allowedAllies(warlord)
    const copies = new Map<Faction, number>()
    for (const [slug, quantity] of main) {
      const card = data.bySlug.get(slug)!
      if (allies.includes(card.faction)) {
        copies.set(card.faction, (copies.get(card.faction) ?? 0) + quantity)
      }
    }
    const ranked = [...copies].sort((a, b) => b[1] - a[1])
    if (ranked.length > 0) {
      allyFaction = ranked[0]![0]
      notes.push(`Allied faction set to ${FACTION_NAMES[allyFaction]} from the cards.`)
      if (ranked.length > 1) {
        notes.push(
          `The deck has cards from more than one faction ${warlord.name} may ally with; only ${FACTION_NAMES[allyFaction]} can be kept.`,
        )
      }
    }
  }
  if (warlord && requiresSynapse(warlord) && !synapse) {
    notes.push('No synapse unit was found in the list; Tyranids decks need one.')
  }

  let name = (parsed.name ?? '').trim() || DEFAULT_NAME
  if (name.length > 27) {
    notes.push(`The name was shortened to 27 characters (from “${name}”).`)
    name = name.slice(0, 27).trimEnd()
  }

  const deck = {
    name,
    warlord: warlord?.slug ?? '',
    allyFaction,
    pledge: pledge?.slug ?? null,
    synapse: synapse?.slug ?? null,
    format: formatSlug,
    cards: [...main].map(([slug, quantity]) => ({ slug, quantity })),
  }
  const validation = validateDeck(deck, data.lookup, data.formats[formatSlug])
  return { deck, validation, unresolved, notes }
}
