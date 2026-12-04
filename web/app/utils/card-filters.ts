/**
 * Helpers for the card filters: the pack-or-cycle picker (one any-of choice, with tri-state
 * cycle and section toggles) and what a play format rules out.
 */
import type { FormatSlug } from '#shared/rules'

export interface ReleasePack {
  slug: string
  name: string
  releaseOrder: number
}

/** A cycle as GET /api/v1/cycles lists it. */
export interface ReleaseCycle {
  slug: string
  name: string
  releaseOrder: number
  official: boolean
  source: string | null
  packs: ReleasePack[]
}

/** A format as GET /api/v1/formats lists it (the fields the filters need). */
export interface FilterFormat {
  slug: FormatSlug
  name: string
  description: string | null
  pledgeCount: number
  rules: { allowedPacks: string[] | null }
}

/** The picker's selection: whole cycles, plus single packs of cycles not wholly selected. */
export interface ReleaseSelection {
  cycle: string[]
  pack: string[]
}

/** `true`, `false` or `'indeterminate'` (some but not all), as UCheckbox takes it. */
export type TriState = boolean | 'indeterminate'

/** How a format is named in the filters: official or not, and whose. */
export const FORMAT_FILTER_LABELS: Record<FormatSlug, string> = {
  ffg: 'Official FFG',
  apoka: 'Unofficial Apoka',
  'anything-goes': 'Anything Goes',
}

/** `(Unofficial - Apoka)` for a community cycle; empty for an FFG one. */
export function unofficialTag(cycle: { official: boolean; source: string | null }): string {
  if (cycle.official) return ''
  return cycle.source ? `(Unofficial - ${cycle.source})` : '(Unofficial)'
}

/** A cycle's name with its unofficial tag, e.g. `Navida Prime Cycle (Unofficial - Apoka)`. */
export function releaseLabel(cycle: {
  name: string
  official: boolean
  source: string | null
}): string {
  const tag = unofficialTag(cycle)
  return tag ? `${cycle.name} ${tag}` : cycle.name
}

/** A group of cycles in the picker: official FFG first, then each unofficial source. */
export interface ReleaseSection {
  key: string
  label: string
  official: boolean
  cycles: ReleaseCycle[]
}

/** Official cycles first, then unofficial ones by source; each in release order. */
export function releaseSections(cycles: readonly ReleaseCycle[]): ReleaseSection[] {
  const sorted = [...cycles]
    .map((c) => ({ ...c, packs: [...c.packs].sort((a, b) => a.releaseOrder - b.releaseOrder) }))
    .sort((a, b) => a.releaseOrder - b.releaseOrder)
  const sections: ReleaseSection[] = []
  const official = sorted.filter((c) => c.official)
  if (official.length) {
    sections.push({
      key: 'official',
      label: 'Official – Fantasy Flight Games',
      official: true,
      cycles: official,
    })
  }
  const sources = [...new Set(sorted.filter((c) => !c.official).map((c) => c.source ?? ''))]
  for (const source of sources) {
    sections.push({
      key: `unofficial-${source || 'other'}`,
      label: source ? `Unofficial – ${source}` : 'Unofficial',
      official: false,
      cycles: sorted.filter((c) => !c.official && (c.source ?? '') === source),
    })
  }
  return sections
}

/** A cycle with one pack of the same name (Core Set, The Great Devourer…) is one option. */
export function isSinglePackCycle(cycle: ReleaseCycle): boolean {
  return cycle.packs.length <= 1
}

/** Every pack slug the selection covers (whole cycles expanded). Unknown slugs are dropped. */
function selectedPacks(cycles: readonly ReleaseCycle[], selection: ReleaseSelection): Set<string> {
  const out = new Set<string>()
  const cycleSlugs = new Set(selection.cycle)
  const packSlugs = new Set(selection.pack)
  for (const cycle of cycles) {
    for (const pack of cycle.packs) {
      if (cycleSlugs.has(cycle.slug) || packSlugs.has(pack.slug)) out.add(pack.slug)
    }
  }
  return out
}

/**
 * The canonical selection for a set of packs: a cycle whose every pack is chosen becomes the
 * cycle, so "all of a cycle" and one of its packs can never both be selected.
 */
function collapse(cycles: readonly ReleaseCycle[], packs: ReadonlySet<string>): ReleaseSelection {
  const out: ReleaseSelection = { cycle: [], pack: [] }
  for (const cycle of cycles) {
    const chosen = cycle.packs.filter((p) => packs.has(p.slug))
    if (chosen.length === 0) continue
    if (chosen.length === cycle.packs.length) out.cycle.push(cycle.slug)
    else out.pack.push(...chosen.map((p) => p.slug))
  }
  return out
}

/**
 * Tidies a selection (e.g. from a URL): whole cycles collapse, packs inside a selected cycle
 * merge into it. Slugs the catalogue does not know are kept, so nothing is lost before the
 * cycles have loaded.
 */
export function normaliseRelease(
  cycles: readonly ReleaseCycle[],
  selection: ReleaseSelection,
): ReleaseSelection {
  if (cycles.length === 0) return { cycle: [...selection.cycle], pack: [...selection.pack] }
  return rebuild(cycles, selectedPacks(cycles, selection), selection)
}

function stateOf(chosen: number, of: number): TriState {
  if (chosen === 0 || of === 0) return false
  return chosen === of ? true : 'indeterminate'
}

/** Whether a cycle is wholly, partly or not selected. */
export function cycleState(
  cycle: ReleaseCycle,
  selection: ReleaseSelection,
  cycles: readonly ReleaseCycle[] = [cycle],
): TriState {
  const packs = selectedPacks(cycles, selection)
  return stateOf(cycle.packs.filter((p) => packs.has(p.slug)).length, cycle.packs.length)
}

/** Whether a whole section of cycles is selected, partly selected or not selected. */
export function sectionState(
  section: Pick<ReleaseSection, 'cycles'>,
  selection: ReleaseSelection,
  cycles: readonly ReleaseCycle[],
  allowed: (pack: string) => boolean = () => true,
): TriState {
  const packs = selectedPacks(cycles, selection)
  const all = section.cycles.flatMap((c) => c.packs).filter((p) => allowed(p.slug))
  return stateOf(all.filter((p) => packs.has(p.slug)).length, all.length)
}

/** Selects (on) or deselects every pack in the given cycles; disallowed packs are skipped. */
export function setCycles(
  cycles: readonly ReleaseCycle[],
  selection: ReleaseSelection,
  slugs: readonly string[],
  on: boolean,
  allowed: (pack: string) => boolean = () => true,
): ReleaseSelection {
  const packs = selectedPacks(cycles, selection)
  const targets = new Set(slugs)
  for (const cycle of cycles) {
    if (!targets.has(cycle.slug)) continue
    for (const pack of cycle.packs) {
      if (!on) packs.delete(pack.slug)
      else if (allowed(pack.slug)) packs.add(pack.slug)
    }
  }
  return rebuild(cycles, packs, selection)
}

/** Selects or deselects one pack. */
export function setPack(
  cycles: readonly ReleaseCycle[],
  selection: ReleaseSelection,
  slug: string,
  on: boolean,
): ReleaseSelection {
  const packs = selectedPacks(cycles, selection)
  if (on) packs.add(slug)
  else packs.delete(slug)
  return rebuild(cycles, packs, selection)
}

/** The canonical selection for a set of packs, keeping slugs the catalogue does not know. */
function rebuild(
  cycles: readonly ReleaseCycle[],
  packs: ReadonlySet<string>,
  previous: ReleaseSelection,
): ReleaseSelection {
  const out = collapse(cycles, packs)
  const knownCycles = new Set(cycles.map((c) => c.slug))
  const knownPacks = new Set(cycles.flatMap((c) => c.packs.map((p) => p.slug)))
  out.cycle.push(...previous.cycle.filter((c) => !knownCycles.has(c)))
  out.pack.push(...previous.pack.filter((p) => !knownPacks.has(p)))
  return out
}

/** Display names for a selection, in catalogue order (cycles then packs). */
export function releaseSummary(
  cycles: readonly ReleaseCycle[],
  selection: ReleaseSelection,
): string[] {
  const names: string[] = []
  for (const section of releaseSections(cycles)) {
    for (const cycle of section.cycles) {
      if (selection.cycle.includes(cycle.slug)) names.push(cycle.name)
      else
        names.push(...cycle.packs.filter((p) => selection.pack.includes(p.slug)).map((p) => p.name))
    }
  }
  return names
}

// ---------------------------------------------------------------------------
// Formats
// ---------------------------------------------------------------------------

/** What a format allows in the filters; `null` format means no restriction. */
export interface FormatAvailability {
  packAllowed: (pack: string) => boolean
  cycleAllowed: (cycle: ReleaseCycle) => boolean
  pledges: boolean
  /** Why a pack or cycle cannot be chosen, for tooltips. */
  packReason: string | null
  /** Why "pledge cards only" cannot be chosen, or null when it can. */
  pledgeReason: string | null
}

export function formatAvailability(format: FilterFormat | null | undefined): FormatAvailability {
  const allowed = format?.rules.allowedPacks ? new Set(format.rules.allowedPacks) : null
  const label = format ? (FORMAT_FILTER_LABELS[format.slug] ?? format.name) : ''
  const pledges = !format || format.pledgeCount > 0
  return {
    packAllowed: (pack) => !allowed || allowed.has(pack),
    cycleAllowed: (cycle) => !allowed || cycle.packs.some((p) => allowed.has(p.slug)),
    pledges,
    packReason: allowed
      ? `Not part of the ${label} format, which allows only its own packs.`
      : null,
    pledgeReason: pledges
      ? null
      : `The ${label} format has no pledge cards: pledges were introduced by Apoka.`,
  }
}

/**
 * The filter changes a format needs: packs and cycles outside it are dropped and, when it has
 * no pledge cards, "pledge cards only" is switched off.
 */
export function restrictToFormat(
  state: ReleaseSelection & { isPledge: boolean | null },
  cycles: readonly ReleaseCycle[],
  format: FilterFormat | null | undefined,
): Partial<ReleaseSelection & { isPledge: boolean | null }> {
  const availability = formatAvailability(format)
  const patch: Partial<ReleaseSelection & { isPledge: boolean | null }> = {}
  if (cycles.length > 0) {
    const packs = selectedPacks(cycles, state)
    const kept = new Set([...packs].filter(availability.packAllowed))
    if (kept.size !== packs.size) Object.assign(patch, collapse(cycles, kept))
  }
  if (!availability.pledges && state.isPledge === true) patch.isPledge = null
  return patch
}
