import { describe, expect, it } from 'vitest'
import {
  copiesLabel,
  cyclesOwnedState,
  ownedFromApi,
  ownedToApi,
  sameCollection,
  setCyclesOwned,
  setPackCopies,
  setPackOwned,
} from '~/utils/collection'
import {
  searchStateFromQuery,
  searchStateToApiQuery,
  searchStateToQuery,
} from '~/utils/card-search'

const warlord = {
  slug: 'warlord-cycle',
  packs: [{ slug: 'the-scourge' }, { slug: 'the-threat-beyond' }],
}
const core = { slug: 'core-set', packs: [{ slug: 'core-set' }] }

describe('collection helpers', () => {
  it('converts to and from the API, in release order', () => {
    const owned = ownedFromApi([
      { slug: 'core-set', quantity: 3 },
      { slug: 'the-scourge', quantity: 1 },
    ])
    expect(owned).toEqual({ 'core-set': 3, 'the-scourge': 1 })
    expect(ownedToApi({ 'the-scourge': 1, 'core-set': 9 }, ['core-set', 'the-scourge'])).toEqual([
      { slug: 'core-set', quantity: 3 },
      { slug: 'the-scourge', quantity: 1 },
    ])
  })

  it('owns packs, keeps their copies, and drops them', () => {
    let owned = setPackOwned({}, 'core-set', true)
    expect(owned).toEqual({ 'core-set': 1 })
    owned = setPackCopies(owned, 'core-set', 3)
    expect(setPackOwned(owned, 'core-set', true)).toEqual({ 'core-set': 3 })
    expect(setPackCopies(owned, 'core-set', 0)).toEqual({})
    expect(setPackOwned(owned, 'core-set', false)).toEqual({})
  })

  it('toggles whole cycles and says how much of them is owned', () => {
    expect(cyclesOwnedState({}, [warlord])).toBe(false)
    expect(cyclesOwnedState({ 'the-scourge': 1 }, [warlord])).toBe('indeterminate')
    const all = setCyclesOwned({ 'the-scourge': 2 }, [warlord, core], true)
    expect(all).toEqual({ 'the-scourge': 2, 'the-threat-beyond': 1, 'core-set': 1 })
    expect(cyclesOwnedState(all, [warlord, core])).toBe(true)
    expect(setCyclesOwned(all, [warlord], false)).toEqual({ 'core-set': 1 })
  })

  it('compares collections and labels copies', () => {
    expect(sameCollection({ a: 1, b: 2 }, { b: 2, a: 1 })).toBe(true)
    expect(sameCollection({ a: 1 }, { a: 2 })).toBe(false)
    expect(copiesLabel(1)).toBe('1 copy')
    expect(copiesLabel(3)).toBe('3 copies')
  })
})

describe('the owned card filter in the URL', () => {
  it('round-trips owned and missing', () => {
    const owned = searchStateFromQuery({ owned: 'true' })
    expect(owned.owned).toBe(true)
    expect(searchStateToQuery(owned)).toMatchObject({ owned: 'true' })
    expect(searchStateToApiQuery(searchStateFromQuery({ owned: 'false' }))).toMatchObject({
      owned: 'false',
    })
    expect(searchStateFromQuery({}).owned).toBeNull()
  })
})
