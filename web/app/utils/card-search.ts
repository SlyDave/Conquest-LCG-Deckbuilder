/**
 * The card search page's state lives in the URL query, so searches are shareable and the
 * browser's back and forward buttons work. These helpers convert between the two.
 */
import type { LocationQuery, LocationQueryRaw } from 'vue-router'
import {
  CARD_TYPES,
  FACTIONS,
  LOYALTIES,
  type CardType,
  type Faction,
  type Loyalty,
} from '#shared/domain'
import { isFormatSlug, type FormatSlug } from '#shared/rules'

export const STAT_KEYS = ['cost', 'command', 'attack', 'health', 'shields'] as const
export type StatKey = (typeof STAT_KEYS)[number]

export const CARD_SORT_KEYS = [
  'relevance',
  'name',
  'cost',
  'command',
  'attack',
  'health',
  'shields',
  'type',
  'faction',
  'release',
] as const
export type CardSort = (typeof CARD_SORT_KEYS)[number]

export type CardView = 'grid' | 'table'

export const PAGE_SIZE = 48

export interface StatRange {
  min: number | null
  max: number | null
}

export interface CardSearchState {
  q: string
  /** Only cards in this format's card pool; other filters the format rules out are disabled. */
  format: FormatSlug | null
  faction: Faction[]
  type: CardType[]
  loyalty: Loyalty[]
  pack: string[]
  cycle: string[]
  trait: string[]
  keyword: string[]
  ranges: Record<StatKey, StatRange>
  isPledge: boolean | null
  unique: boolean | null
  /** Cards in packs the signed-in user owns (true) or does not own (false); null for all. */
  owned: boolean | null
  sort: CardSort | null
  order: 'asc' | 'desc'
  page: number
  view: CardView
}

export function emptySearchState(): CardSearchState {
  return {
    q: '',
    format: null,
    faction: [],
    type: [],
    loyalty: [],
    pack: [],
    cycle: [],
    trait: [],
    keyword: [],
    ranges: Object.fromEntries(STAT_KEYS.map((k) => [k, { min: null, max: null }])) as Record<
      StatKey,
      StatRange
    >,
    isPledge: null,
    unique: null,
    owned: null,
    sort: null,
    order: 'asc',
    page: 1,
    view: 'grid',
  }
}

function first(value: LocationQuery[string] | undefined): string | undefined {
  const v = Array.isArray(value) ? value[0] : value
  return v ?? undefined
}

function list(value: LocationQuery[string] | undefined): string[] {
  const values = Array.isArray(value) ? value : value ? [value] : []
  return values
    .flatMap((v) => (v ?? '').split(','))
    .map((v) => v.trim())
    .filter(Boolean)
}

function oneOf<T extends string>(allowed: readonly T[], values: string[]): T[] {
  return [...new Set(values.filter((v): v is T => (allowed as readonly string[]).includes(v)))]
}

function int(value: string | undefined): number | null {
  if (value === undefined || value === '') return null
  const n = Number(value)
  return Number.isInteger(n) && n >= 0 && n <= 999 ? n : null
}

function bool(value: string | undefined): boolean | null {
  if (value === 'true' || value === '1') return true
  if (value === 'false' || value === '0') return false
  return null
}

export function searchStateFromQuery(query: LocationQuery): CardSearchState {
  const state = emptySearchState()
  state.q = (first(query.q) ?? '').trim().slice(0, 200)
  const format = first(query.format)
  state.format = format && isFormatSlug(format) ? format : null
  state.faction = oneOf(FACTIONS, list(query.faction))
  state.type = oneOf(CARD_TYPES, list(query.type))
  state.loyalty = oneOf(LOYALTIES, list(query.loyalty))
  state.pack = [...new Set(list(query.pack))]
  state.cycle = [...new Set(list(query.cycle))]
  state.trait = [...new Set(list(query.trait))]
  state.keyword = [...new Set(list(query.keyword))]
  for (const key of STAT_KEYS) {
    state.ranges[key] = { min: int(first(query[`${key}Min`])), max: int(first(query[`${key}Max`])) }
  }
  state.isPledge = bool(first(query.isPledge))
  state.unique = bool(first(query.unique))
  state.owned = bool(first(query.owned))
  const sort = first(query.sort)
  state.sort =
    sort && (CARD_SORT_KEYS as readonly string[]).includes(sort) ? (sort as CardSort) : null
  state.order = first(query.order) === 'desc' ? 'desc' : 'asc'
  const page = int(first(query.page))
  state.page = page && page > 0 ? page : 1
  state.view = first(query.view) === 'table' ? 'table' : 'grid'
  return state
}

/** Filters only (what the API understands), without defaults, as comma-joined strings. */
function filterQuery(state: CardSearchState): Record<string, string> {
  const out: Record<string, string> = {}
  if (state.q) out.q = state.q
  if (state.format) out.format = state.format
  for (const key of ['faction', 'type', 'loyalty', 'cycle', 'pack', 'trait', 'keyword'] as const) {
    if (state[key].length > 0) out[key] = state[key].join(',')
  }
  for (const key of STAT_KEYS) {
    const { min, max } = state.ranges[key]
    if (min !== null) out[`${key}Min`] = String(min)
    if (max !== null) out[`${key}Max`] = String(max)
  }
  if (state.isPledge !== null) out.isPledge = String(state.isPledge)
  if (state.unique !== null) out.unique = String(state.unique)
  if (state.owned !== null) out.owned = String(state.owned)
  if (state.sort) out.sort = state.sort
  if (state.order === 'desc') out.order = 'desc'
  return out
}

/** The page URL's query for a state; defaults are left out to keep URLs short. */
export function searchStateToQuery(state: CardSearchState): LocationQueryRaw {
  const out: LocationQueryRaw = filterQuery(state)
  if (state.page > 1) out.page = String(state.page)
  if (state.view !== 'grid') out.view = state.view
  return out
}

/** The query for GET /api/v1/cards. */
export function searchStateToApiQuery(state: CardSearchState): Record<string, string | number> {
  return { ...filterQuery(state), page: state.page, pageSize: PAGE_SIZE }
}

/** The query for GET /api/v1/card-facets: the filters only, so counts follow them. */
export function searchStateToFacetQuery(state: CardSearchState): Record<string, string> {
  const { sort: _sort, order: _order, ...filters } = filterQuery(state)
  return filters
}

/** How many filters (besides the search text) are active, for the mobile filter button. */
export function activeFilterCount(state: CardSearchState): number {
  let n =
    (state.format ? 1 : 0) +
    state.faction.length +
    state.type.length +
    state.loyalty.length +
    state.pack.length +
    state.cycle.length +
    state.trait.length +
    state.keyword.length
  for (const key of STAT_KEYS) {
    if (state.ranges[key].min !== null || state.ranges[key].max !== null) n++
  }
  if (state.isPledge !== null) n++
  if (state.unique !== null) n++
  if (state.owned !== null) n++
  return n
}

/** `Captain Cato Sicarius` → `captain-cato-sicarius` (matches the server's slugify). */
export function slugifyName(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/['’"]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}
