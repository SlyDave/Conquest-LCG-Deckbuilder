import { describe, expect, it } from 'vitest'
import {
  activeFilterCount,
  searchStateFromQuery,
  searchStateToApiQuery,
  searchStateToFacetQuery,
  searchStateToQuery,
  slugifyName,
} from '~/utils/card-search'

describe('card search URL state', () => {
  it('reads repeated and comma-separated values, drops unknown ones and round-trips', () => {
    const state = searchStateFromQuery({
      q: ' cato ',
      faction: ['orks,tau', 'nonsense'],
      type: 'warlord',
      costMin: '2',
      costMax: 'x',
      unique: 'true',
      sort: 'cost',
      order: 'desc',
      page: '3',
      view: 'table',
    })
    expect(state).toMatchObject({
      q: 'cato',
      faction: ['orks', 'tau'],
      type: ['warlord'],
      unique: true,
      sort: 'cost',
      order: 'desc',
      page: 3,
      view: 'table',
    })
    expect(state.ranges.cost).toEqual({ min: 2, max: null })
    expect(activeFilterCount(state)).toBe(5)

    const query = searchStateToQuery(state)
    expect(query).toEqual({
      q: 'cato',
      faction: 'orks,tau',
      type: 'warlord',
      costMin: '2',
      unique: 'true',
      sort: 'cost',
      order: 'desc',
      page: '3',
      view: 'table',
    })
    expect(searchStateFromQuery(query as Record<string, string>)).toEqual(state)
    expect(searchStateToApiQuery(state)).toMatchObject({ page: 3, pageSize: 48 })
    expect(searchStateToApiQuery(state)).not.toHaveProperty('view')
  })

  it('reads a known format, counts it as a filter and sends it to the facet query', () => {
    const state = searchStateFromQuery({ format: 'ffg', faction: 'orks', sort: 'cost', page: '2' })
    expect(state.format).toBe('ffg')
    expect(activeFilterCount(state)).toBe(2)
    expect(searchStateToQuery(state)).toMatchObject({ format: 'ffg' })
    expect(searchStateToFacetQuery(state)).toEqual({ format: 'ffg', faction: 'orks' })
    expect(searchStateFromQuery({ format: 'standard' }).format).toBeNull()
  })

  it('leaves defaults out of the URL', () => {
    expect(searchStateToQuery(searchStateFromQuery({}))).toEqual({})
  })

  it('slugifies names like the server', () => {
    expect(slugifyName('Sicarius’s Chosen')).toBe('sicariuss-chosen')
    expect(slugifyName('Ulthwé Spirit Stone')).toBe('ulthwe-spirit-stone')
  })
})
