/**
 * Loads every page of a deck list endpoint (a user's own decks rarely run past a few pages),
 * so the page can filter and sort them without another round trip.
 */
import type { DeckPage, DeckSummary } from '#shared/api/decks'

export async function fetchAllDecks(
  url: string,
  query: Record<string, string> = {},
  fetcher: typeof $fetch = $fetch,
): Promise<DeckSummary[]> {
  const items: DeckSummary[] = []
  for (let page = 1; page <= 20; page++) {
    const data = await fetcher<DeckPage>(url, { query: { ...query, page, pageSize: 100 } })
    items.push(...data.items)
    if (items.length >= data.total || data.items.length === 0) break
  }
  return items
}
