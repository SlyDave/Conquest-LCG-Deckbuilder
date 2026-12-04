/** Faction metadata for the UI: display names, colours and glyph keys. */
export const FACTION_SLUGS = [
  'space-marines',
  'astra-militarum',
  'orks',
  'chaos',
  'dark-eldar',
  'eldar',
  'tau',
  'tyranids',
  'necrons',
  'neutral',
] as const

export type FactionSlug = (typeof FACTION_SLUGS)[number]

export interface FactionMeta {
  slug: FactionSlug
  name: string
  /** CSS colour (a theme variable) for chips, tiles and accents. */
  color: string
  /** Text colour that meets WCAG AA on `color`. */
  onColor: string
}

const ON_DARK = '#f0f0ea'
const ON_LIGHT = '#0b0b0c'

export const FACTIONS: Record<FactionSlug, FactionMeta> = {
  'space-marines': {
    slug: 'space-marines',
    name: 'Space Marines',
    color: 'var(--color-faction-space-marines)',
    onColor: ON_DARK,
  },
  'astra-militarum': {
    slug: 'astra-militarum',
    name: 'Astra Militarum',
    color: 'var(--color-faction-astra-militarum)',
    onColor: ON_DARK,
  },
  orks: { slug: 'orks', name: 'Orks', color: 'var(--color-faction-orks)', onColor: ON_DARK },
  chaos: { slug: 'chaos', name: 'Chaos', color: 'var(--color-faction-chaos)', onColor: ON_DARK },
  'dark-eldar': {
    slug: 'dark-eldar',
    name: 'Dark Eldar',
    color: 'var(--color-faction-dark-eldar)',
    onColor: ON_DARK,
  },
  eldar: { slug: 'eldar', name: 'Eldar', color: 'var(--color-faction-eldar)', onColor: ON_DARK },
  tau: { slug: 'tau', name: 'Tau', color: 'var(--color-faction-tau)', onColor: ON_LIGHT },
  tyranids: {
    slug: 'tyranids',
    name: 'Tyranids',
    color: 'var(--color-faction-tyranids)',
    onColor: ON_DARK,
  },
  necrons: {
    slug: 'necrons',
    name: 'Necrons',
    color: 'var(--color-faction-necrons)',
    onColor: ON_LIGHT,
  },
  neutral: {
    slug: 'neutral',
    name: 'Neutral',
    color: 'var(--color-faction-neutral)',
    onColor: ON_DARK,
  },
}

export function isFactionSlug(value: string): value is FactionSlug {
  return (FACTION_SLUGS as readonly string[]).includes(value)
}
