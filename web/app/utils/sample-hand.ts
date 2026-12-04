/**
 * The sample-hand drawer on the advanced deck page. The draw pile is the main deck plus the
 * signature squad; the warlord, pledge and synapse unit start set aside (in play), so they are
 * never drawn.
 */
export interface DrawCard {
  slug: string
  name: string
}

export interface HandState {
  library: DrawCard[]
  hand: DrawCard[]
  mulligans: number
}

export type Random = () => number

/** Fisher–Yates shuffle (returns a new array). */
export function shuffle<T>(items: readonly T[], random: Random = Math.random): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j]!, out[i]!]
  }
  return out
}

export function buildLibrary(
  lines: readonly { quantity: number; card: DrawCard }[],
  setAside: ReadonlySet<string> = new Set(),
): DrawCard[] {
  return lines
    .filter((line) => !setAside.has(line.card.slug))
    .flatMap((line) =>
      Array.from({ length: line.quantity }, () => ({ slug: line.card.slug, name: line.card.name })),
    )
}

export function newHand(library: readonly DrawCard[], size: number, random?: Random): HandState {
  const shuffled = shuffle(library, random)
  return { hand: shuffled.slice(0, size), library: shuffled.slice(size), mulligans: 0 }
}

/** Shuffles the hand back and draws a fresh one of the same size. */
export function mulligan(state: HandState, random?: Random): HandState {
  const size = state.hand.length
  const next = newHand([...state.library, ...state.hand], size, random)
  return { ...next, mulligans: state.mulligans + 1 }
}

export function drawOne(state: HandState): HandState {
  if (state.library.length === 0) return state
  const [top, ...rest] = state.library
  return { ...state, hand: [...state.hand, top!], library: rest }
}
