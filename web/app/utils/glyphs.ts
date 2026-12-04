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
