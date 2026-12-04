/**
 * Proxy printout geometry: poker-size cards (63 × 88 mm) laid out 3 × 3 on A4 portrait,
 * centred, with cut marks in the margins along every card edge.
 */
export const A4 = { width: 210, height: 297 } as const
export const CARD_MM = { width: 63, height: 88 } as const
export const GRID = { columns: 3, rows: 3 } as const
export const PER_PAGE = GRID.columns * GRID.rows
/** How far cut marks reach into the margin (mm). */
export const CUT_MARK_LENGTH = 5

export interface PrintItem {
  slug: string
  name: string
  /** Image variant to print. */
  variant: 'front' | 'bloodied'
  kind: 'cards' | 'backs'
}

export interface PrintLine extends Omit<PrintItem, 'variant'> {
  quantity: number
  variant?: PrintItem['variant']
}

/** One entry per copy, in list order. */
export function expandLines(lines: readonly PrintLine[]): PrintItem[] {
  return lines.flatMap((line) =>
    Array.from({ length: Math.max(0, Math.floor(line.quantity)) }, () => ({
      slug: line.slug,
      name: line.name,
      variant: line.variant ?? 'front',
      kind: line.kind,
    })),
  )
}

export function pageCount(cardCount: number, perPage = PER_PAGE): number {
  return cardCount <= 0 ? 0 : Math.ceil(cardCount / perPage)
}

/** Splits the copies into pages of at most `perPage` cards. */
export function paginate<T>(items: readonly T[], perPage = PER_PAGE): T[][] {
  const pages: T[][] = []
  for (let i = 0; i < items.length; i += perPage) pages.push(items.slice(i, i + perPage))
  return pages
}

/** Margins that centre the grid on the sheet. */
export function sheetMargins() {
  const gridWidth = GRID.columns * CARD_MM.width
  const gridHeight = GRID.rows * CARD_MM.height
  return {
    left: (A4.width - gridWidth) / 2,
    top: (A4.height - gridHeight) / 2,
    gridWidth,
    gridHeight,
  }
}

export interface CutMark {
  x1: number
  y1: number
  x2: number
  y2: number
}

/** Cut marks (in mm on the sheet) outside the grid, one at each column and row edge. */
export function cutMarks(): CutMark[] {
  const { left, top, gridWidth, gridHeight } = sheetMargins()
  const marks: CutMark[] = []
  const gap = 1
  for (let c = 0; c <= GRID.columns; c++) {
    const x = left + c * CARD_MM.width
    marks.push({ x1: x, y1: top - gap - CUT_MARK_LENGTH, x2: x, y2: top - gap })
    marks.push({
      x1: x,
      y1: top + gridHeight + gap,
      x2: x,
      y2: top + gridHeight + gap + CUT_MARK_LENGTH,
    })
  }
  for (let r = 0; r <= GRID.rows; r++) {
    const y = top + r * CARD_MM.height
    marks.push({ x1: left - gap - CUT_MARK_LENGTH, y1: y, x2: left - gap, y2: y })
    marks.push({
      x1: left + gridWidth + gap,
      y1: y,
      x2: left + gridWidth + gap + CUT_MARK_LENGTH,
      y2: y,
    })
  }
  return marks
}
