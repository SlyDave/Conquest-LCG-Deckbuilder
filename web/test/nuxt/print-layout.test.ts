import { describe, expect, it } from 'vitest'
import {
  cutMarks,
  expandLines,
  pageCount,
  paginate,
  sheetMargins,
  PER_PAGE,
} from '~/utils/print-layout'
import { buildLibrary, drawOne, mulligan, newHand } from '~/utils/sample-hand'

describe('print layout', () => {
  it('fits nine poker-size cards on A4 with even margins', () => {
    expect(PER_PAGE).toBe(9)
    const m = sheetMargins()
    expect(m.gridWidth).toBe(189)
    expect(m.gridHeight).toBe(264)
    expect(m.left).toBeCloseTo(10.5)
    expect(m.top).toBeCloseTo(16.5)
  })

  it('counts pages and splits copies into pages of nine', () => {
    expect(pageCount(0)).toBe(0)
    expect(pageCount(1)).toBe(1)
    expect(pageCount(9)).toBe(1)
    expect(pageCount(10)).toBe(2)
    expect(pageCount(51)).toBe(6)
    const copies = expandLines([
      { slug: 'a', name: 'A', quantity: 3, kind: 'cards' },
      { slug: 'b', name: 'B', quantity: 0, kind: 'cards' },
      { slug: 'c', name: 'C', quantity: 8, kind: 'cards', variant: 'bloodied' },
    ])
    expect(copies).toHaveLength(11)
    expect(copies[10]).toMatchObject({ slug: 'c', variant: 'bloodied' })
    const pages = paginate(copies)
    expect(pages.map((p) => p.length)).toEqual([9, 2])
  })

  it('draws cut marks outside the grid at every card edge', () => {
    const marks = cutMarks()
    expect(marks).toHaveLength(16)
    const { left, top } = sheetMargins()
    for (const mark of marks) {
      const outside = mark.x2 < left || mark.y2 < top || mark.x1 > left + 189 || mark.y1 > top + 264
      expect(outside).toBe(true)
    }
  })
})

describe('sample hand', () => {
  const lines = [
    { quantity: 3, card: { slug: 'a', name: 'A' } },
    { quantity: 4, card: { slug: 'b', name: 'B' } },
    { quantity: 1, card: { slug: 'pledge', name: 'Pledge' } },
  ]
  it('leaves set-aside cards out and draws, mulligans and draws one', () => {
    const library = buildLibrary(lines, new Set(['pledge']))
    expect(library).toHaveLength(7)
    let state = newHand(library, 5, () => 0.3)
    expect(state.hand).toHaveLength(5)
    expect(state.library).toHaveLength(2)
    state = mulligan(state, () => 0.7)
    expect(state.mulligans).toBe(1)
    expect(state.hand.length + state.library.length).toBe(7)
    state = drawOne(drawOne(drawOne(state)))
    expect(state.hand).toHaveLength(7)
    expect(state.library).toHaveLength(0)
  })
})
