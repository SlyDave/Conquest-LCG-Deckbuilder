import { describe, expect, it, vi } from 'vitest'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import CardsPage from '~/pages/cards/index.vue'
import type { CardPage } from '../../shared/api/cards'
import { summary } from './fixtures'

const calls: string[] = []
const page: CardPage = {
  items: [
    summary({ slug: 'captain-cato-sicarius', name: 'Captain Cato Sicarius', type: 'warlord' }),
    summary({ slug: 'doom', name: 'Doom', faction: 'eldar', type: 'event', banned: true }),
  ],
  page: 1,
  pageSize: 48,
  total: 2,
}

registerEndpoint('/api/v1/cards', (event: { path?: string; url?: URL }) => {
  calls.push(event.url ? `${event.url.pathname}${event.url.search}` : (event.path ?? ''))
  return page
})
registerEndpoint('/api/v1/card-facets', () => ({
  traits: [{ name: 'Ultramarines', count: 20 }],
  keywords: [{ keyword: 'deep-strike', count: 49 }],
}))
registerEndpoint('/api/v1/cycles', () => ({
  items: [
    {
      slug: 'core-set',
      name: 'Core Set',
      releaseOrder: 1,
      packs: [{ slug: 'core-set', name: 'Core Set', releaseOrder: 1 }],
    },
  ],
}))

describe('card search page', () => {
  it('renders results from the API with a count, links and banned markers', async () => {
    const wrapper = await mountSuspended(CardsPage, { route: '/cards?q=sicar' })
    expect(wrapper.get('[data-testid="result-count"]').text()).toContain('2 cards')
    const grid = wrapper.get('[data-testid="card-grid"]')
    expect(grid.find('a[href="/cards/captain-cato-sicarius"]').text()).toContain(
      'Captain Cato Sicarius',
    )
    expect(grid.find('a[href="/cards/doom"]').text()).toContain('Banned')
    expect(
      (
        wrapper.get('[data-testid="card-search-input"] input, input[type="search"]')
          .element as HTMLInputElement
      ).value,
    ).toBe('sicar')
    expect(calls.some((c) => c.includes('q=sicar'))).toBe(true)
  })

  it('writes a filter change to the URL and refetches with it', async () => {
    const wrapper = await mountSuspended(CardsPage, { route: '/cards?q=sicar' })
    const router = useRouter()
    await wrapper
      .findAll('[data-testid="card-filters"]')[0]!
      .get('button[data-faction="orks"]')
      .trigger('click')
    await vi.waitFor(() =>
      expect(router.currentRoute.value.query).toMatchObject({ q: 'sicar', faction: 'orks' }),
    )
    expect(router.currentRoute.value.path).toBe('/cards')
    await vi.waitFor(() => expect(calls.some((c) => c.includes('faction=orks'))).toBe(true))
  })

  it('shows the table view when the URL asks for it', async () => {
    const wrapper = await mountSuspended(CardsPage, { route: '/cards?view=table' })
    const table = wrapper.get('[data-testid="card-table"]')
    expect(table.text()).toContain('Doom')
    expect(table.find('a[href="/cards/doom"]').exists()).toBe(true)
  })
})
