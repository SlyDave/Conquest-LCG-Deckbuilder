/**
 * Turns printed card text into structured lines for <RulesText>: triggered-ability labels
 * ("Reaction:", "Combat Action:"…) become bold, game-symbol tokens (RESOURCE, FAITH…) become
 * icons, ATK and HP become stat abbreviations, and newlines become separate lines.
 * Returns plain data (no HTML), so card text can never inject markup.
 */
import type { GameSymbolName } from './glyphs'
import { keywordLabel } from './card-meta'
import { KEYWORD_GLOSSARY } from './keyword-glossary'

export type RulesSegment =
  | { kind: 'text'; text: string }
  | { kind: 'trigger'; text: string }
  | { kind: 'symbol'; symbol: GameSymbolName; text: string }
  | { kind: 'stat'; text: string; label: string }
  | { kind: 'keyword'; text: string; keyword: string; value: number | null }

export type RulesLine = RulesSegment[]

/** Upper-case tokens in card text that stand for a printed game symbol. */
export const SYMBOL_TOKENS: Record<string, GameSymbolName> = {
  RESOURCE: 'resource',
  RESOURCES: 'resource',
  FAITH: 'faith',
  MATERIAL: 'material',
  STRONGPOINT: 'strongpoint',
  TECHNOLOGY: 'technology',
  TECH: 'technology',
}

export const STAT_TOKENS: Record<string, string> = { ATK: 'attack', HP: 'hit points' }

const TRIGGER_WORDS = [
  '(?:Forced |Deploy |Combat |Command |Headquarters )?(?:Reaction|Action|Interrupt)',
  '(?:Forced )?(?:Battle|Commit|Activity)(?: Ability)?',
  'While [Cc]aptured',
].join('|')

/** A trigger label at the start of a line, or at the start of a quoted gained ability. */
const TRIGGER = new RegExp(`(^|[“"])(${TRIGGER_WORDS}):`, 'g')
const TOKEN = new RegExp(
  `\\b(${[...Object.keys(SYMBOL_TOKENS), ...Object.keys(STAT_TOKENS)].join('|')})\\b`,
  'g',
)

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** Printed name → keyword slug, matched case-insensitively ("No Wargear attachments"). */
const KEYWORD_NAMES = new Map(
  Object.keys(KEYWORD_GLOSSARY).map((slug) => [keywordLabel(slug).toLowerCase(), slug]),
)
/**
 * A keyword as printed: its name (longest first, so "No Wargear Attachments" beats "No
 * Attachments"), an optional value in brackets, and not inside a longer word. The first letter
 * must be a capital (checked after matching), so "ranged skirmish" and "a mobile unit" stay
 * plain words; keywords that take a value need it.
 */
const KEYWORD = new RegExp(
  `(?<![\\p{L}])(${[...KEYWORD_NAMES.keys()]
    .sort((a, b) => b.length - a.length)
    .map(escapeRegExp)
    .join('|')})(?:\\s?\\((\\d+|X)\\))?(?![\\p{L}])`,
  'giu',
)

function splitKeywords(text: string): RulesSegment[] {
  const out: RulesSegment[] = []
  let last = 0
  for (const match of text.matchAll(KEYWORD)) {
    const name = match[1]!
    const first = name.charAt(0)
    if (first !== first.toUpperCase()) continue
    const keyword = KEYWORD_NAMES.get(name.toLowerCase())!
    // A keyword that takes a value is one only with it: "After you Deep Strike this unit" is a verb.
    if (KEYWORD_GLOSSARY[keyword]!.valued && match[2] === undefined) continue
    if (match.index > last) out.push(...splitTokens(text.slice(last, match.index)))
    const raw = match[2]
    const value = raw === undefined || raw.toUpperCase() === 'X' ? null : Number(raw)
    out.push({ kind: 'keyword', text: match[0], keyword, value })
    last = match.index + match[0].length
  }
  if (last < text.length) out.push(...splitTokens(text.slice(last)))
  return out
}

function splitTokens(text: string): RulesSegment[] {
  const out: RulesSegment[] = []
  let last = 0
  for (const match of text.matchAll(TOKEN)) {
    const token = match[1]!
    const at = match.index
    if (at > last) out.push({ kind: 'text', text: text.slice(last, at) })
    const symbol = SYMBOL_TOKENS[token]
    if (symbol) out.push({ kind: 'symbol', symbol, text: token.toLowerCase() })
    else out.push({ kind: 'stat', text: token, label: STAT_TOKENS[token]! })
    last = at + token.length
  }
  if (last < text.length) out.push({ kind: 'text', text: text.slice(last) })
  return out
}

function parseLine(line: string, keywords: boolean): RulesLine {
  const split = keywords ? splitKeywords : splitTokens
  const out: RulesLine = []
  let last = 0
  for (const match of line.matchAll(TRIGGER)) {
    const lead = match[1]!
    const start = match.index + lead.length
    if (start > last) out.push(...split(line.slice(last, start)))
    out.push({ kind: 'trigger', text: `${match[2]}:` })
    last = match.index + match[0].length
  }
  if (last < line.length) out.push(...split(line.slice(last)))
  return out
}

/**
 * Parses card text into lines of segments. With `keywords`, printed keywords ("Armorbane",
 * "Deep Strike (2)", "HIVE MIND") become keyword segments too, for glossary tooltips.
 */
export function parseRulesText(
  text: string | null | undefined,
  options: { keywords?: boolean } = {},
): RulesLine[] {
  if (!text) return []
  return text
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => parseLine(line, options.keywords ?? false))
}

/** Plain-text version for meta descriptions and alt text (tokens become words). */
export function rulesTextToPlain(text: string | null | undefined): string {
  return parseRulesText(text)
    .map((line) => line.map((s) => s.text).join(''))
    .join(' ')
}
