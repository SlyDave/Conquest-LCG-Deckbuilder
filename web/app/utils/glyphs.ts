/**
 * Our own simple SVG glyphs (24 × 24 viewBox, evenodd fill), drawn for this site.
 * Deliberately generic geometric marks: no Games Workshop iconography is reproduced.
 */
import type { FactionSlug } from './factions'

export interface Glyph {
  /** evenodd-filled paths */
  fill?: string[]
  /** stroked paths (2px, square caps) */
  stroke?: string[]
}

/** Gear outline with `teeth` square teeth and a round hole. */
export function cogPath(teeth = 8, outer = 10.5, inner = 8, hole = 3.2, c = 12): string {
  const step = (Math.PI * 2) / teeth
  const points: string[] = []
  for (let i = 0; i < teeth; i++) {
    const a = i * step
    const t = step * 0.22
    const pts: [number, number][] = [
      [inner, a - step / 2 + t],
      [inner, a - t * 1.2],
      [outer, a - t * 0.8],
      [outer, a + t * 0.8],
      [inner, a + t * 1.2],
    ]
    for (const [r, ang] of pts) {
      points.push(`${(c + r * Math.cos(ang)).toFixed(2)} ${(c + r * Math.sin(ang)).toFixed(2)}`)
    }
  }
  return `M${points.join('L')}Z M${c + hole} ${c}a${hole} ${hole} 0 1 0 ${-2 * hole} 0a${hole} ${hole} 0 1 0 ${2 * hole} 0Z`
}

export const SKULL =
  'M12 2C7 2 4 5.5 4 10c0 2.6 1.1 4.5 3 5.6V20h2v-2h2v2h2v-2h2v2h2v-4.4c1.9-1.1 3-3 3-5.6 0-4.5-3-8-8-8Z' +
  'M8.6 9.2a2.1 2.1 0 1 1 0 4.2 2.1 2.1 0 0 1 0-4.2Z' +
  'M15.4 9.2a2.1 2.1 0 1 1 0 4.2 2.1 2.1 0 0 1 0-4.2Z' +
  'M12 13.6l1.1 1.9h-2.2Z'

function claw(x: number): string {
  return `M${x - 4} 2C${x + 4.5} 6 ${x + 4.5} 15 ${x - 1.5} 22C${x + 0.8} 15 ${x + 0.5} 8 ${x - 4} 2Z`
}

export const FACTION_GLYPHS: Record<FactionSlug, Glyph> = {
  'space-marines': {
    fill: ['M12 2l8 3v6c0 5-3.5 8.6-8 11-4.5-2.4-8-6-8-11V5Z M7 8.5l5 4 5-4v3.2l-5 4-5-4Z'],
  },
  'astra-militarum': {
    fill: ['M12 2.5l2.8 6.6 7.2.6-5.5 4.7 1.7 7-6.2-3.8-6.2 3.8 1.7-7L2 9.7l7.2-.6Z'],
  },
  orks: {
    fill: [
      'M3 4h18v5l-2.25 3-2.25-3-2.25 3L12 9l-2.25 3L7.5 9l-2.25 3L3 9Z',
      'M3 20h18v-4.5l-2.25-2.5-2.25 2.5-2.25-2.5L12 15.5 9.75 13 7.5 15.5 5.25 13 3 15.5Z',
    ],
  },
  chaos: {
    stroke: ['M12 2v20M2 12h20M4.9 4.9l14.2 14.2M19.1 4.9L4.9 19.1'],
    fill: ['M12 8.5a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7Z'],
  },
  'dark-eldar': {
    fill: [
      'M3 21C8 15 12.5 9.5 21 3c-3.5 7-8 12-15 18.5Z',
      'M21 21C16 15 11.5 9.5 3 3c3.5 7 8 12 15 18.5Z',
    ],
  },
  eldar: {
    fill: ['M12 2l7 10-7 10-7-10Z M12 7.2l3.6 4.8L12 16.8 8.4 12Z', 'M11 1h2v22h-2Z'],
  },
  tau: {
    fill: ['M12 8.5a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7Z', 'M3 20h18v2H3Z'],
    stroke: ['M5.8 17.2A8 8 0 1 1 18.2 17.2'],
  },
  tyranids: { fill: [claw(6), claw(12.5), claw(19)] },
  necrons: {
    fill: [
      'M12 2l8.7 5v10L12 22l-8.7-5V7Z M12 5.4L6.3 8.7v6.6L12 18.6l5.7-3.3V8.7Z',
      'M11 7.5h2v9h-2Z',
    ],
  },
  neutral: {
    fill: ['M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18Z M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10Z'],
  },
}

export type GameSymbolName = 'resource' | 'faith' | 'material' | 'strongpoint' | 'technology'

export const GAME_SYMBOLS: Record<GameSymbolName, Glyph> = {
  resource: { fill: ['M12 2l8.7 5v10L12 22l-8.7-5V7Z M12 7l4.3 2.5v5L12 17l-4.3-2.5v-5Z'] },
  faith: {
    fill: [
      'M12 2c1.5 4 6 6.5 6 12a6 6 0 0 1-12 0c0-3.2 1.8-5 3-7 .4 2 1.2 3 2.2 3.6C11.6 8 11.4 5 12 2Z',
    ],
  },
  material: { fill: ['M5 13l2.5-5h9l2.5 5Z', 'M2 20l2.5-5h15l2.5 5Z'] },
  strongpoint: { fill: ['M5 21V5h3v3h2.5V5h3v3H16V5h3v16h-5v-4a2 2 0 0 0-4 0v4Z'] },
  technology: {
    fill: [
      'M6 6h12v12H6Z M9 9v6h6V9Z',
      'M8 2h2v4H8Z M14 2h2v4h-2Z M8 18h2v4H8Z M14 18h2v4h-2Z M2 8h4v2H2Z M2 14h4v2H2Z M18 8h4v2h-4Z M18 14h4v2h-4Z',
    ],
  },
}

// ---- Release symbols ------------------------------------------------------------------------

/** `n` spokes from radius `r1` to `r2` around the centre, as one stroked path. */
function spokes(n: number, r1: number, r2: number, offset = 0): string {
  return Array.from({ length: n }, (_, i) => {
    const a = offset + (i * Math.PI * 2) / n
    const p = (r: number) =>
      `${(12 + r * Math.cos(a)).toFixed(2)} ${(12 + r * Math.sin(a)).toFixed(2)}`
    return `M${p(r1)}L${p(r2)}`
  }).join('')
}

/** `n` arrowheads pointing outwards, tips at radius `tip`. */
function arrowheads(n: number, tip: number, length = 3.6, half = 2): string {
  return Array.from({ length: n }, (_, i) => {
    const a = (i * Math.PI * 2) / n - Math.PI / 2
    const [c, s] = [Math.cos(a), Math.sin(a)]
    const at = (along: number, across: number) =>
      `${(12 + along * c - across * s).toFixed(2)} ${(12 + along * s + across * c).toFixed(2)}`
    return `M${at(tip, 0)}L${at(tip - length, half)}L${at(tip - length, -half)}Z`
  }).join(' ')
}

const circle = (cx: number, cy: number, r: number) =>
  `M${cx + r} ${cy}a${r} ${r} 0 1 0 ${-2 * r} 0a${r} ${r} 0 1 0 ${2 * r} 0Z`

/**
 * The set symbol printed beside each card's number, one per cycle (a deluxe expansion and the
 * Core Set count as their own cycle). Redrawn as simple 24 × 24 marks after the printed symbols,
 * which are too small in the card scans to reuse. Keyed by cycle slug.
 */
export const RELEASE_SYMBOLS: Record<string, Glyph> = {
  // A hammer.
  'core-set': { fill: ['M4 3.5h16l1 1.5v4.5l-1 1.5h-6.2V21h-3.6V11H4L3 9.5V5Z'] },
  // A horned skull.
  'warlord-cycle': {
    fill: [
      'M1.5 2c.3 4.6 2.4 7.6 6 8.6l1-2.1C5.6 7.6 3.3 5.6 1.5 2Z',
      'M22.5 2c-.3 4.6-2.4 7.6-6 8.6l-1-2.1c2.9-.9 5.2-2.9 7-6.5Z',
      'M12 6.5c-3.9 0-6.4 2.5-6.4 6 0 2 .9 3.5 2.4 4.4V21h2v-1.6h1.3V21h1.4v-1.6H14V21h2v-4.1c1.5-.9 2.4-2.4 2.4-4.4 0-3.5-2.5-6-6.4-6Z' +
        circle(9.4, 12.8, 1.7) +
        circle(14.6, 12.8, 1.7) +
        'M12 15.4l1 1.7h-2Z',
    ],
  },
  // A coil, closing on itself.
  'the-great-devourer': {
    fill: [circle(12, 12, 9.5) + circle(9.6, 14.4, 6.8) + circle(7.4, 15.4, 2.1)],
  },
  // A planet with a lit crescent.
  'planetfall-cycle': {
    fill: [circle(12, 12, 9) + 'M17.6 9.4A6.6 6.6 0 0 1 9.4 17.6A9.2 9.2 0 0 0 17.6 9.4Z'],
  },
  // A domed tower with a doorway.
  'legions-of-death': {
    fill: [
      'M12 2.5a2.2 2.2 0 0 1 2.2 2.2V6l2.3 3v4l2.5 2.5V21H5v-5.5L7.5 13V9l2.3-3V4.7A2.2 2.2 0 0 1 12 2.5Z' +
        'M10.4 15.5h3.2V21h-3.2Z M11.2 8.6h1.6v3.6h-1.6Z',
    ],
  },
  // An eight-spoked wheel.
  'death-world-cycle': {
    fill: [circle(12, 12, 10) + circle(12, 12, 8) + circle(12, 12, 2.4)],
    stroke: [spokes(8, 2, 8.6, Math.PI / 8)],
  },
  // A stepped block with an N cut out.
  'navida-prime-cycle': {
    fill: [
      'M3 3h7v3h11v15H3Z M5.5 12.5v6.5H7.2v-3.7l2.6 3.7h1.6v-6.5H9.7v3.7l-2.6-3.7Z M15 8.5v5h1.8v-5Z',
    ],
  },
  // A fleur-de-lis.
  'defenders-of-the-faith': {
    fill: [
      'M12 1.5c-2.4 3.2-3.4 6.2-2 10.5h4c1.4-4.3.4-7.3-2-10.5Z',
      'M9.6 12.6C7.4 8.6 3.3 8.6 2.4 11.4c-.7 2.3 1.6 4 3.6 2.9-1-.2-1.6-1-1.3-1.9.5-1.4 2.7-1.2 4.9.2Z',
      'M14.4 12.6c2.2-4 6.3-4 7.2-1.2.7 2.3-1.6 4-3.6 2.9 1-.2 1.6-1 1.3-1.9-.5-1.4-2.7-1.2-4.9.2Z',
      'M6.5 12.6h11v2.2h-11Z',
      'M10.4 14.8h3.2l.5 3.6c.7 1 1.9 1.5 3.2 1.6-1.6 1.4-3.6 1.3-5.3.1-1.7 1.2-3.7 1.3-5.3-.1 1.3-.1 2.5-.6 3.2-1.6Z',
    ],
  },
  // Eight arrows from a hub.
  'confrontation-cycle': {
    fill: [circle(12, 12, 2.6), arrowheads(8, 11.5)],
    stroke: [spokes(8, 2, 8.4, -Math.PI / 2)],
  },
  // A ribbed column.
  'chronicles-of-heroes': {
    fill: [
      'M6.5 2.5h11v3h-3.8v13h3.8v3h-11v-3h3.8v-13H6.5Z',
      'M6.3 8h3.2v1.4H6.3Z M6.3 10.8h3.2v1.4H6.3Z M6.3 13.6h3.2V15H6.3Z',
    ],
  },
  // A banded disc beneath a ring.
  'bloodied-path-cycle': {
    fill: [
      circle(12, 12, 9.5) +
        circle(12, 7.4, 2.8) +
        circle(12, 7.4, 1.6) +
        'M3.2 11.6h17.6v1.1H3.2Z M4 15.2h16v1.1H4Z M6.2 18.6h11.6v1.1H6.2Z',
    ],
  },
}
