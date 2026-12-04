import { describe, expect, it } from 'vitest'
import {
  cycleState,
  formatAvailability,
  normaliseRelease,
  releaseLabel,
  releaseSections,
  releaseSummary,
  restrictToFormat,
  sectionState,
  setCycles,
  setPack,
  type FilterFormat,
  type ReleaseCycle,
} from '~/utils/card-filters'

const pack = (slug: string, releaseOrder: number) => ({ slug, name: slug, releaseOrder })
const cycles: ReleaseCycle[] = [
  {
    slug: 'navida-prime-cycle',
    name: 'Navida Prime Cycle',
    releaseOrder: 7,
    official: false,
    source: 'Apoka',
    packs: [pack('aligned-stars', 24), pack('the-shadow-in-the-warp', 23)],
  },
  {
    slug: 'core-set',
    name: 'Core Set',
    releaseOrder: 1,
    official: true,
    source: null,
    packs: [pack('core-set', 1)],
  },
  {
    slug: 'warlord-cycle',
    name: 'Warlord Cycle',
    releaseOrder: 2,
    official: true,
    source: null,
    packs: [pack('the-howl-of-blackmane', 2), pack('the-scourge', 3), pack('gift', 4)],
  },
]
const warlord = cycles[2]!
const none = { cycle: [], pack: [] }

const ffg: FilterFormat = {
  slug: 'ffg',
  name: 'FFG',
  description: null,
  pledgeCount: 0,
  rules: { allowedPacks: ['core-set', 'the-howl-of-blackmane', 'the-scourge', 'gift'] },
}
const apoka: FilterFormat = {
  slug: 'apoka',
  name: 'Apoka',
  description: null,
  pledgeCount: 28,
  rules: { allowedPacks: null },
}

describe('pack and cycle picker', () => {
  it('lists official cycles first, then each unofficial source, labelled', () => {
    const sections = releaseSections(cycles)
    expect(sections.map((s) => s.key)).toEqual(['official', 'unofficial-Apoka'])
    expect(sections[0]!.cycles.map((c) => c.slug)).toEqual(['core-set', 'warlord-cycle'])
    expect(sections[1]!.label).toBe('Unofficial – Apoka')
    expect(sections[1]!.cycles[0]!.packs.map((p) => p.slug)).toEqual([
      'the-shadow-in-the-warp',
      'aligned-stars',
    ])
    expect(releaseLabel(cycles[0]!)).toBe('Navida Prime Cycle (Unofficial - Apoka)')
    expect(releaseLabel(cycles[1]!)).toBe('Core Set')
  })

  it('gives cycles and sections three states', () => {
    expect(cycleState(warlord, none, cycles)).toBe(false)
    expect(cycleState(warlord, { cycle: [], pack: ['the-scourge'] }, cycles)).toBe('indeterminate')
    expect(cycleState(warlord, { cycle: ['warlord-cycle'], pack: [] }, cycles)).toBe(true)
    const official = releaseSections(cycles)[0]!
    expect(sectionState(official, { cycle: ['core-set'], pack: [] }, cycles)).toBe('indeterminate')
    expect(sectionState(official, { cycle: ['core-set', 'warlord-cycle'], pack: [] }, cycles)).toBe(
      true,
    )
  })

  it('selects and clears a whole cycle, never a cycle and one of its packs together', () => {
    const on = setCycles(cycles, { cycle: [], pack: ['the-scourge'] }, ['warlord-cycle'], true)
    expect(on).toEqual({ cycle: ['warlord-cycle'], pack: [] })
    expect(setCycles(cycles, on, ['warlord-cycle'], false)).toEqual(none)
    // Ticking the last pack of a cycle collapses to the cycle; unticking one expands it.
    const twoPacks = { cycle: [], pack: ['the-howl-of-blackmane', 'the-scourge'] }
    expect(setPack(cycles, twoPacks, 'gift', true)).toEqual({ cycle: ['warlord-cycle'], pack: [] })
    expect(setPack(cycles, on, 'gift', false)).toEqual({
      cycle: [],
      pack: ['the-howl-of-blackmane', 'the-scourge'],
    })
    // A URL with both is tidied the same way.
    expect(normaliseRelease(cycles, { cycle: ['warlord-cycle'], pack: ['the-scourge'] })).toEqual({
      cycle: ['warlord-cycle'],
      pack: [],
    })
  })

  it('section toggles skip packs the format rules out', () => {
    const allowed = formatAvailability(ffg).packAllowed
    const all = cycles.map((c) => c.slug)
    expect(setCycles(cycles, none, all, true, allowed)).toEqual({
      cycle: ['core-set', 'warlord-cycle'],
      pack: [],
    })
  })

  it('keeps unknown slugs until the catalogue has loaded', () => {
    expect(normaliseRelease([], { cycle: ['x'], pack: ['y'] })).toEqual({
      cycle: ['x'],
      pack: ['y'],
    })
    expect(normaliseRelease(cycles, { cycle: ['gone'], pack: [] })).toEqual({
      cycle: ['gone'],
      pack: [],
    })
  })

  it('summarises a selection in catalogue order', () => {
    expect(
      releaseSummary(cycles, { cycle: ['navida-prime-cycle', 'core-set'], pack: ['the-scourge'] }),
    ).toEqual(['Core Set', 'the-scourge', 'Navida Prime Cycle'])
  })
})

describe('format restrictions', () => {
  it('disables unofficial packs and pledges under FFG, nothing under Apoka', () => {
    const f = formatAvailability(ffg)
    expect(f.packAllowed('core-set')).toBe(true)
    expect(f.packAllowed('aligned-stars')).toBe(false)
    expect(f.cycleAllowed(cycles[0]!)).toBe(false)
    expect(f.pledges).toBe(false)
    expect(f.pledgeReason).toMatch(/Official FFG format has no pledge cards/)
    expect(f.packReason).toMatch(/Official FFG/)

    const a = formatAvailability(apoka)
    expect(a.cycleAllowed(cycles[0]!)).toBe(true)
    expect(a.pledges).toBe(true)
    expect(a.pledgeReason).toBeNull()
    expect(formatAvailability(null).pledges).toBe(true)
  })

  it('unsets the filters a format rules out', () => {
    const state = {
      cycle: ['navida-prime-cycle', 'core-set'],
      pack: ['the-scourge'],
      isPledge: true,
    }
    expect(restrictToFormat(state, cycles, ffg)).toEqual({
      cycle: ['core-set'],
      pack: ['the-scourge'],
      isPledge: null,
    })
    expect(restrictToFormat(state, cycles, apoka)).toEqual({})
    expect(restrictToFormat({ cycle: [], pack: [], isPledge: null }, cycles, ffg)).toEqual({})
  })
})
