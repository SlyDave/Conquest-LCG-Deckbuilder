import type { CardFacets } from '#shared/api/cards'
import type { TraitCounts } from '~/utils/keyword-glossary'

/**
 * How many cards in the whole catalogue have each trait and name it in their text, for trait
 * tooltips. Fetched once on the client (the tooltips only show there) and shared by key.
 */
export function useTraitCounts() {
  const { data } = useLazyFetch<CardFacets>('/api/v1/card-facets', {
    key: 'trait-catalogue',
    server: false,
  })
  return computed<TraitCounts>(
    () =>
      new Map(
        (data.value?.traits ?? []).map((t) => [t.name, { total: t.total, mentions: t.mentions }]),
      ),
  )
}

/** Trait counts straight from facets already loaded (filters, the builder). */
export function traitCountsFrom(facets: CardFacets | null | undefined): TraitCounts {
  return new Map(
    (facets?.traits ?? []).map((t) => [t.name, { total: t.total, mentions: t.mentions }]),
  )
}
