/**
 * Play formats (decision 17), as described on the old site's play formats page.
 */
import type { Format } from './types'

/**
 * Core construction values shared by every built-in format. Decision 3 (does the pledge count
 * towards the 50?) is still open: flip `pledgeCountsTowardsMinimum` here to change it everywhere.
 */
export const CORE_CONSTRUCTION = {
  pledgeCountsTowardsMinimum: false,
  minimumDeckSize: 50,
  maxCopies: 3,
  deckNameMax: 27,
} as const satisfies Pick<
  Format,
  'pledgeCountsTowardsMinimum' | 'minimumDeckSize' | 'maxCopies' | 'deckNameMax'
>

/** Cycles published by Fantasy Flight Games; everything else is Apoka (fan-made). */
export const FFG_CYCLES: ReadonlySet<string> = new Set([
  'core-set',
  'warlord-cycle',
  'the-great-devourer',
  'planetfall-cycle',
  'legions-of-death',
  'death-world-cycle',
])

export const FORMAT_SLUGS = ['ffg', 'apoka', 'anything-goes'] as const
export type FormatSlug = (typeof FORMAT_SLUGS)[number]
export const DEFAULT_FORMAT: FormatSlug = 'apoka'

export interface PackInfo {
  slug: string
  cycle: string
}

export function isOfficialPack(pack: PackInfo): boolean {
  return FFG_CYCLES.has(pack.cycle)
}

export interface FormatSources {
  /** Slugs from `data/banlist.md`. */
  banList: readonly string[]
  /** Every pack with its cycle (`data/seed/packs.json` or the catalogue API). */
  packs: readonly PackInfo[]
}

/** Builds the three built-in formats from the ban list and the pack catalogue. */
export function buildFormats(sources: FormatSources): Record<FormatSlug, Format> {
  const officialPacks = new Set(sources.packs.filter(isOfficialPack).map((pack) => pack.slug))
  const bans = new Set(sources.banList)
  return {
    ffg: {
      slug: 'ffg',
      name: 'FFG',
      description:
        'The official format played while Fantasy Flight Games made the game: FFG cards only, with no bans and no errata.',
      allowedPacks: officialPacks,
      banList: new Set(),
      banMode: 'ignore',
      errata: 'none',
      ...CORE_CONSTRUCTION,
    },
    apoka: {
      slug: 'apoka',
      name: 'Apoka',
      description:
        'The fan-made standard: all FFG and Apoka cards. Banned cards may be put in a deck but cannot be played, and the latest errata apply.',
      allowedPacks: null,
      banList: bans,
      banMode: 'warn',
      errata: 'latest',
      ...CORE_CONSTRUCTION,
    },
    'anything-goes': {
      slug: 'anything-goes',
      name: 'Anything Goes',
      description:
        'The most casual format: all FFG and Apoka cards, with some or all bans and errata ignored.',
      allowedPacks: null,
      banList: new Set(),
      banMode: 'ignore',
      errata: 'optional',
      ...CORE_CONSTRUCTION,
    },
  }
}

export function isFormatSlug(slug: string): slug is FormatSlug {
  return (FORMAT_SLUGS as readonly string[]).includes(slug)
}

export function isPackLegal(format: Format, pack: string): boolean {
  return format.allowedPacks === null || format.allowedPacks.has(pack)
}
