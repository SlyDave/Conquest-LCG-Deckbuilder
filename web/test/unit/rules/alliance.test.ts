import { describe, expect, it } from 'vitest'
import {
  ALIGNMENT_WHEEL,
  allowedAllies,
  isAllowedAlly,
  isWheelFaction,
  wheelNeighbours,
} from '../../../shared/rules'

describe('the Alignment wheel', () => {
  it('matches the legacy order', () => {
    expect(ALIGNMENT_WHEEL).toEqual([
      'astra-militarum',
      'space-marines',
      'tau',
      'eldar',
      'dark-eldar',
      'chaos',
      'orks',
    ])
  })

  it('wraps around at both ends', () => {
    expect(wheelNeighbours('astra-militarum')).toEqual(['orks', 'space-marines'])
    expect(wheelNeighbours('orks')).toEqual(['chaos', 'astra-militarum'])
    expect(wheelNeighbours('eldar')).toEqual(['tau', 'dark-eldar'])
  })

  it('has no neighbours for factions off the wheel', () => {
    expect(wheelNeighbours('tyranids')).toEqual([])
    expect(wheelNeighbours('necrons')).toEqual([])
    expect(wheelNeighbours('neutral')).toEqual([])
    expect(isWheelFaction('tyranids')).toBe(false)
    expect(isWheelFaction('tau')).toBe(true)
  })
})

describe('allowedAllies', () => {
  it('offers the two wheel neighbours by default', () => {
    expect(allowedAllies({ slug: 'any', faction: 'space-marines' })).toEqual([
      'astra-militarum',
      'tau',
    ])
  })

  it('limits Commander Starblaze to Astra Militarum', () => {
    expect(allowedAllies({ slug: 'commander-starblaze', faction: 'tau' })).toEqual([
      'astra-militarum',
    ])
  })

  it('lets Farseer Tadheris ally as if Astra Militarum', () => {
    expect(allowedAllies({ slug: 'farseer-tadheris', faction: 'eldar' })).toEqual([
      'space-marines',
      'orks',
    ])
  })

  it('gives Gorzod, Tyranids and Necrons no ally', () => {
    expect(allowedAllies({ slug: 'gorzod', faction: 'orks' })).toEqual([])
    expect(allowedAllies({ slug: 'any', faction: 'tyranids' })).toEqual([])
    expect(allowedAllies({ slug: 'any', faction: 'necrons' })).toEqual([])
  })

  it('keeps Kariaq Dreadking on the normal neighbours', () => {
    expect(allowedAllies({ slug: 'kariaq-dreadking', faction: 'dark-eldar' })).toEqual([
      'eldar',
      'chaos',
    ])
  })

  it('treats no ally as always allowed', () => {
    expect(isAllowedAlly({ slug: 'gorzod', faction: 'orks' }, null)).toBe(true)
    expect(isAllowedAlly({ slug: 'gorzod', faction: 'orks' }, 'chaos')).toBe(false)
  })
})
