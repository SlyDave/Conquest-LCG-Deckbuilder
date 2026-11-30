/**
 * Turns printed card text into structured lines for <RulesText>: triggered-ability labels
 * ("Reaction:", "Combat Action:"…) become bold, game-symbol tokens (RESOURCE, FAITH…) become
 * icons, ATK and HP become stat abbreviations, and newlines become separate lines.
 * Returns plain data (no HTML), so card text can never inject markup.
 */
import type { GameSymbolName } from './glyphs'

export type RulesSegment =
  | { kind: 'text'; text: string }
  | { kind: 'trigger'; text: string }
  | { kind: 'symbol'; symbol: GameSymbolName; text: string }
  | { kind: 'stat'; text: string; label: string }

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

function parseLine(line: string): RulesLine {
  const out: RulesLine = []
  let last = 0
  for (const match of line.matchAll(TRIGGER)) {
    const lead = match[1]!
    const start = match.index + lead.length
    if (start > last) out.push(...splitTokens(line.slice(last, start)))
    out.push({ kind: 'trigger', text: `${match[2]}:` })
    last = match.index + match[0].length
  }
  if (last < line.length) out.push(...splitTokens(line.slice(last)))
  return out
}

export function parseRulesText(text: string | null | undefined): RulesLine[] {
  if (!text) return []
  return text
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map(parseLine)
}

/** Plain-text version for meta descriptions and alt text (tokens become words). */
export function rulesTextToPlain(text: string | null | undefined): string {
  return parseRulesText(text)
    .map((line) => line.map((s) => s.text).join(''))
    .join(' ')
}
