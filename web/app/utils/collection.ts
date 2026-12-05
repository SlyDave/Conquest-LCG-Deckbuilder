/**
 * Helpers for a user's collection: which packs they own and how many copies of each, as a
 * map from pack slug to copies. A pack missing from the map is not owned.
 */
import { COLLECTION_MAX_COPIES } from '#shared/domain'
import type { TriState } from '~/utils/card-filters'

export type OwnedPacks = Record<string, number>

export interface CollectionCycle {
  slug: string
  packs: { slug: string }[]
}

/** The API's `{ packs: [{ slug, quantity }] }` as a map. */
export function ownedFromApi(packs: readonly { slug: string; quantity: number }[]): OwnedPacks {
  return Object.fromEntries(packs.map((p) => [p.slug, p.quantity]))
}

/** The map as the API's body, in the order given by `order` (release order), unknown packs last. */
export function ownedToApi(
  owned: OwnedPacks,
  order: readonly string[] = [],
): { slug: string; quantity: number }[] {
  const rank = new Map(order.map((slug, i) => [slug, i]))
  return Object.entries(owned)
    .filter(([, quantity]) => quantity > 0)
    .map(([slug, quantity]) => ({ slug, quantity: clampCopies(quantity) }))
    .sort(
      (a, b) =>
        (rank.get(a.slug) ?? Infinity) - (rank.get(b.slug) ?? Infinity) ||
        a.slug.localeCompare(b.slug),
    )
}

export function clampCopies(n: number): number {
  return Math.min(COLLECTION_MAX_COPIES, Math.max(1, Math.round(n)))
}

/** Owns or stops owning one pack; owning keeps the copies already set, else one. */
export function setPackOwned(owned: OwnedPacks, slug: string, on: boolean): OwnedPacks {
  if (on) return { ...owned, [slug]: owned[slug] ?? 1 }
  return Object.fromEntries(Object.entries(owned).filter(([key]) => key !== slug))
}

/** Sets how many copies of a pack are owned; 0 removes it. */
export function setPackCopies(owned: OwnedPacks, slug: string, copies: number): OwnedPacks {
  if (copies <= 0) return setPackOwned(owned, slug, false)
  return { ...owned, [slug]: clampCopies(copies) }
}

/** Every pack of the cycles owned (keeping copies already set), or none of them. */
export function setCyclesOwned(
  owned: OwnedPacks,
  cycles: readonly CollectionCycle[],
  on: boolean,
): OwnedPacks {
  let next = owned
  for (const cycle of cycles) {
    for (const pack of cycle.packs) next = setPackOwned(next, pack.slug, on)
  }
  return next
}

/** Whether all, none or some of the cycles' packs are owned. */
export function cyclesOwnedState(owned: OwnedPacks, cycles: readonly CollectionCycle[]): TriState {
  const packs = cycles.flatMap((c) => c.packs)
  const n = packs.filter((p) => owned[p.slug]).length
  if (n === 0) return false
  return n === packs.length ? true : 'indeterminate'
}

/** Two collections hold the same packs and copies. */
export function sameCollection(a: OwnedPacks, b: OwnedPacks): boolean {
  const ka = Object.keys(a).filter((k) => a[k]! > 0)
  const kb = Object.keys(b).filter((k) => b[k]! > 0)
  return ka.length === kb.length && ka.every((k) => a[k] === b[k])
}

/** `3 copies`, `1 copy`. */
export function copiesLabel(n: number): string {
  return `${n} ${n === 1 ? 'copy' : 'copies'}`
}
