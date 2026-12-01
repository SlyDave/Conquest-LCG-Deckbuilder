/**
 * Custom card creator: the design model, JSON save/load, and rich-text layout for the SVG
 * card frame. Everything runs in the browser; nothing is uploaded.
 */
import { z } from 'zod'
import { STAT_TOKENS, SYMBOL_TOKENS, parseRulesText, type RulesSegment } from './rules-text'
import type { GameSymbolName } from './glyphs'

export const CREATOR_TYPES = [
  'army',
  'attachment',
  'event',
  'support',
  'warlord',
  'planet',
] as const
export type CreatorType = (typeof CREATOR_TYPES)[number]

export const CREATOR_FACTIONS = [
  'astra-militarum',
  'space-marines',
  'tau',
  'eldar',
  'dark-eldar',
  'chaos',
  'orks',
  'tyranids',
  'necrons',
  'neutral',
] as const
export type CreatorFaction = (typeof CREATOR_FACTIONS)[number]

export const CREATOR_LOYALTIES = ['common', 'loyal', 'signature'] as const

export const TYPE_LABELS: Record<CreatorType, string> = {
  army: 'Army',
  attachment: 'Attachment',
  event: 'Event',
  support: 'Support',
  warlord: 'Warlord',
  planet: 'Planet',
}

/** Faction colours as plain hex (the exported SVG cannot read CSS variables). */
export const FACTION_HEX: Record<CreatorFaction, { band: string; on: string }> = {
  'space-marines': { band: '#2f6db5', on: '#f0f0ea' },
  'astra-militarum': { band: '#6b7340', on: '#f0f0ea' },
  orks: { band: '#4d8a2a', on: '#f0f0ea' },
  chaos: { band: '#9b1f1f', on: '#f0f0ea' },
  'dark-eldar': { band: '#5a2d72', on: '#f0f0ea' },
  eldar: { band: '#1d7f7a', on: '#f0f0ea' },
  tau: { band: '#c08a2e', on: '#0b0b0c' },
  tyranids: { band: '#8e3d96', on: '#f0f0ea' },
  necrons: { band: '#1a9a68', on: '#0b0b0c' },
  neutral: { band: '#72726d', on: '#f0f0ea' },
}

/** Export sizes in pixels (cards are 63 × 88 mm; planets are landscape). */
export const CARD_PX = { width: 750, height: 1050 } as const
export const PLANET_PX = { width: 1050, height: 750 } as const

export function canvasSize(type: CreatorType) {
  return type === 'planet' ? PLANET_PX : CARD_PX
}

const stat = (max: number) => z.number().int().min(0).max(max).nullable()

export const ArtState = z.object({
  /** Object URL in the page; a data URL in saved JSON. */
  src: z.string().nullable(),
  naturalWidth: z.number().positive().nullable(),
  naturalHeight: z.number().positive().nullable(),
  /** 1 = cover the art window exactly; larger zooms in. */
  zoom: z.number().min(1).max(8),
  /** Offset of the image centre from the window centre, in card pixels. */
  offsetX: z.number(),
  offsetY: z.number(),
})
export type ArtState = z.infer<typeof ArtState>

export const CardDesign = z.object({
  name: z.string().max(60),
  faction: z.enum(CREATOR_FACTIONS),
  type: z.enum(CREATOR_TYPES),
  loyalty: z.enum(CREATOR_LOYALTIES),
  unique: z.boolean(),
  cost: stat(20),
  command: z.number().int().min(0).max(5),
  attack: stat(20),
  health: stat(30),
  shields: z.number().int().min(0).max(5),
  traits: z.string().max(120),
  text: z.string().max(1200),
  flavour: z.string().max(400),
  illustrator: z.string().max(60),
  warlord: z.object({
    startingHand: stat(20),
    startingResources: stat(20),
    bloodiedAttack: stat(20),
    bloodiedHealth: stat(30),
    bloodiedText: z.string().max(800),
  }),
  planet: z.object({
    cards: stat(9),
    resources: stat(9),
    material: z.boolean(),
    strongpoint: z.boolean(),
    technology: z.boolean(),
  }),
  art: ArtState,
})
export type CardDesign = z.infer<typeof CardDesign>

/** Saved JSON: a versioned envelope around the design. */
export const SavedDesign = z.object({
  format: z.literal('conquest-custom-card'),
  version: z.literal(1),
  design: CardDesign,
})

export function emptyArt(): ArtState {
  return { src: null, naturalWidth: null, naturalHeight: null, zoom: 1, offsetX: 0, offsetY: 0 }
}

export function defaultDesign(): CardDesign {
  return {
    name: 'Untitled card',
    faction: 'space-marines',
    type: 'army',
    loyalty: 'common',
    unique: false,
    cost: 2,
    command: 1,
    attack: 2,
    health: 3,
    shields: 0,
    traits: 'Soldier.',
    text: '',
    flavour: '',
    illustrator: '',
    warlord: {
      startingHand: 7,
      startingResources: 7,
      bloodiedAttack: 1,
      bloodiedHealth: 5,
      bloodiedText: '',
    },
    planet: { cards: 1, resources: 1, material: true, strongpoint: false, technology: false },
    art: emptyArt(),
  }
}

/** A filled-in example (our own invented card), for the "Load example" button. */
export function exampleDesign(): CardDesign {
  return {
    ...defaultDesign(),
    name: 'Brother-Sergeant Vael',
    faction: 'space-marines',
    type: 'army',
    loyalty: 'loyal',
    unique: true,
    cost: 3,
    command: 2,
    attack: 3,
    health: 4,
    shields: 1,
    traits: 'Soldier. Veteran.',
    text: 'Reaction: After Brother-Sergeant Vael is declared as an attacker, gain 1 RESOURCE.\nCombat Action: Exhaust a Soldier unit you control at this planet to give Vael +2 ATK for its next attack this phase.',
    flavour: '“Hold the line until the last bolt is spent.”',
    illustrator: 'Your name here',
  }
}

/** Serialises a design for download. `artDataUrl` replaces the page-only object URL. */
export function serializeDesign(design: CardDesign, artDataUrl: string | null): string {
  const saved = {
    format: 'conquest-custom-card' as const,
    version: 1 as const,
    design: { ...design, art: { ...design.art, src: artDataUrl } },
  }
  return JSON.stringify(saved, null, 2)
}

export type ParseResult = { ok: true; design: CardDesign } | { ok: false; error: string }

/** Parses saved JSON. Only `data:image/…` artwork is accepted. */
export function parseDesign(json: string): ParseResult {
  let raw: unknown
  try {
    raw = JSON.parse(json)
  } catch {
    return { ok: false, error: 'That file is not valid JSON.' }
  }
  const parsed = SavedDesign.safeParse(raw)
  if (!parsed.success) {
    return { ok: false, error: 'That file is not a custom card saved by this creator.' }
  }
  const design = parsed.data.design
  if (design.art.src && !/^data:image\/(png|jpeg|webp|gif);base64,/.test(design.art.src)) {
    design.art = emptyArt()
  }
  return { ok: true, design }
}

/** A safe file name from the card name. */
export function fileStem(name: string): string {
  const stem = name
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return stem || 'custom-card'
}

// ---------------------------------------------------------------------------------------------
// Rich text layout
// ---------------------------------------------------------------------------------------------

export interface TextStyle {
  bold?: boolean
  italic?: boolean
  /** CSS font-family list; the body font when omitted. */
  family?: string
}

/** Measures `text` at `size` px in the card's body font. */
export type Measure = (text: string, size: number, style: TextStyle) => number

export interface LaidRun {
  kind: 'text' | 'trigger' | 'stat' | 'symbol'
  text: string
  symbol?: GameSymbolName
  x: number
  width: number
  bold: boolean
  italic: boolean
}
export interface LaidLine {
  runs: LaidRun[]
  /** Baseline y, relative to the top of the box. */
  y: number
  width: number
}
export interface LaidText {
  lines: LaidLine[]
  fontSize: number
  height: number
  overflow: boolean
}

export const BODY_FONT = "'Saira Variable', 'Saira', sans-serif"
export const DISPLAY_FONT = "'Black Ops One', 'Saira Variable', sans-serif"
export const MONO_FONT = "'Share Tech Mono', monospace"

let measureCtx: CanvasRenderingContext2D | null | undefined

/** Canvas-based measurement when available; otherwise a width estimate (tests, SSR). */
export const defaultMeasure: Measure = (text, size, style) => {
  if (measureCtx === undefined) {
    try {
      measureCtx =
        typeof document !== 'undefined'
          ? (document.createElement('canvas').getContext('2d') ?? null)
          : null
    } catch {
      measureCtx = null
    }
  }
  if (measureCtx && typeof measureCtx.measureText === 'function') {
    measureCtx.font = `${style.italic ? 'italic ' : ''}${style.bold ? 700 : 400} ${size}px ${style.family ?? BODY_FONT}`
    const w = measureCtx.measureText(text).width
    if (Number.isFinite(w) && w > 0) return w
  }
  const display = style.family === DISPLAY_FONT ? 0.72 : style.bold ? 0.56 : 0.5
  return text.length * size * display
}

interface Token {
  kind: LaidRun['kind'] | 'space'
  text: string
  symbol?: GameSymbolName
  bold: boolean
  italic: boolean
}

function tokenise(segments: RulesSegment[], italic: boolean): Token[] {
  const out: Token[] = []
  for (const seg of segments) {
    if (seg.kind === 'symbol') {
      out.push({ kind: 'symbol', text: seg.text, symbol: seg.symbol, bold: false, italic })
      continue
    }
    const bold = seg.kind === 'trigger' || seg.kind === 'stat' || seg.kind === 'keyword'
    // Keywords (only parsed on request) print as bold text.
    const kind = seg.kind === 'keyword' ? 'text' : seg.kind
    for (const part of seg.text.split(/(\s+)/)) {
      if (!part) continue
      if (/^\s+$/.test(part)) out.push({ kind: 'space', text: ' ', bold: false, italic })
      else out.push({ kind, text: part, bold, italic })
    }
  }
  return out
}

interface Paragraph {
  segments: RulesSegment[]
  italic: boolean
  centred: boolean
  /** Extra space above, in line heights. */
  gapBefore: number
}

function layoutAt(
  paragraphs: Paragraph[],
  width: number,
  size: number,
  measure: Measure,
  lineHeight: number,
): { lines: LaidLine[]; height: number } {
  const lines: LaidLine[] = []
  const lh = size * lineHeight
  let y = 0
  const symbolW = size * 0.95
  for (const para of paragraphs) {
    y += para.gapBefore * lh
    const tokens = tokenise(para.segments, para.italic)
    let runs: LaidRun[] = []
    let x = 0
    let pendingSpace = 0
    const flush = () => {
      y += lh
      const lineWidth = x
      const shift = para.centred ? Math.max(0, (width - lineWidth) / 2) : 0
      lines.push({
        runs: runs.map((r) => ({ ...r, x: r.x + shift })),
        y: y - lh * 0.28,
        width: lineWidth,
      })
      runs = []
      x = 0
      pendingSpace = 0
    }
    for (const t of tokens) {
      if (t.kind === 'space') {
        if (runs.length) pendingSpace = measure(' ', size, t)
        continue
      }
      const w = t.kind === 'symbol' ? symbolW : measure(t.text, size, t)
      if (runs.length && x + pendingSpace + w > width) flush()
      const start = runs.length ? x + pendingSpace : 0
      // Merge with the previous run when the style matches, so text stays as words.
      const prev = runs.at(-1)
      if (
        prev &&
        prev.kind !== 'symbol' &&
        t.kind !== 'symbol' &&
        prev.bold === t.bold &&
        prev.italic === t.italic &&
        pendingSpace > 0
      ) {
        prev.text += ` ${t.text}`
        prev.width = start + w - prev.x
      } else {
        runs.push({
          kind: t.kind,
          text: t.text,
          symbol: t.symbol,
          x: start,
          width: w,
          bold: t.bold,
          italic: t.italic,
        })
      }
      x = start + w
      pendingSpace = 0
    }
    if (runs.length) flush()
  }
  return { lines, height: y }
}

/** `[RESOURCE]` and friends, as typed in the creator, become the bare tokens the parser reads. */
export function unbracket(text: string | undefined): string {
  return (text ?? '').replace(/\[([A-Z]+)\]/g, (match, token: string, at: number, all: string) => {
    if (!(token in SYMBOL_TOKENS || token in STAT_TOKENS)) return match
    // Keep a word boundary on both sides so the parser still sees the token.
    const before = /\w/.test(all.charAt(at - 1)) ? ' ' : ''
    const after = /\w/.test(all.charAt(at + match.length)) ? ' ' : ''
    return `${before}${token}${after}`
  })
}

export interface TextBlock {
  traits?: string
  text?: string
  flavour?: string
}

/**
 * Lays out traits, rules text and flavour text in a box, shrinking the font from `maxSize`
 * to `minSize` until it fits.
 */
export function layoutCardText(
  block: TextBlock,
  box: { width: number; height: number },
  options: { maxSize?: number; minSize?: number; lineHeight?: number; measure?: Measure } = {},
): LaidText {
  const { maxSize = 30, minSize = 16, lineHeight = 1.25, measure = defaultMeasure } = options
  const paragraphs: Paragraph[] = []
  if (block.traits?.trim()) {
    paragraphs.push({
      segments: [{ kind: 'trigger', text: block.traits.trim() }],
      italic: true,
      centred: true,
      gapBefore: 0,
    })
  }
  parseRulesText(unbracket(block.text)).forEach((segments, i) => {
    paragraphs.push({
      segments,
      italic: false,
      centred: false,
      gapBefore: paragraphs.length ? (i === 0 ? 0.35 : 0.15) : 0,
    })
  })
  const flavour = block.flavour?.trim()
  if (flavour) {
    paragraphs.push({
      segments: [{ kind: 'text', text: flavour }],
      italic: true,
      centred: true,
      gapBefore: paragraphs.length ? 0.5 : 0,
    })
  }
  let size = maxSize
  let result = layoutAt(paragraphs, box.width, size, measure, lineHeight)
  while (result.height > box.height && size > minSize) {
    size = Math.max(minSize, size - 1)
    result = layoutAt(paragraphs, box.width, size, measure, lineHeight)
  }
  return {
    lines: result.lines,
    fontSize: size,
    height: result.height,
    overflow: result.height > box.height,
  }
}

/** Where the art sits inside its window: cover-fit, then zoom and offset. */
export function artPlacement(
  art: ArtState,
  window: { x: number; y: number; width: number; height: number },
) {
  if (!art.naturalWidth || !art.naturalHeight) return null
  const cover = Math.max(window.width / art.naturalWidth, window.height / art.naturalHeight)
  const scale = cover * art.zoom
  const width = art.naturalWidth * scale
  const height = art.naturalHeight * scale
  // Keep the window covered: clamp the offset to the image's spare room.
  const maxX = Math.max(0, (width - window.width) / 2)
  const maxY = Math.max(0, (height - window.height) / 2)
  const offsetX = Math.min(maxX, Math.max(-maxX, art.offsetX))
  const offsetY = Math.min(maxY, Math.max(-maxY, art.offsetY))
  return {
    x: window.x + (window.width - width) / 2 + offsetX,
    y: window.y + (window.height - height) / 2 + offsetY,
    width,
    height,
    offsetX,
    offsetY,
  }
}
