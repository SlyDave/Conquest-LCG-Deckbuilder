import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import { getQuery } from 'h3'
import CardBrowser from '~/components/builder/CardBrowser.vue'
import { useDeckBuilder } from '~/composables/useDeckBuilder'
import { summary } from './fixtures'
import { squadCard, warlordCard } from './deck-fixtures'
import { withApp } from './with-app'

const USER = {
  id: '01a22c00-0000-7000-8000-000000000002',
  username: 'Ciaphas',
  role: 'user' as const,
  displayName: 'Ciaphas Cain',
  avatar: null,
}

/** The `owned` value of every request to the builder's card list, in order. */
let ownedQueries: (string | undefined)[] = []
let ownedTotal = 1

registerEndpoint('/api/v1/cards/legal', (event) => {
  const owned = getQuery(event).owned as string | undefined
  ownedQueries.push(owned)
  const items =
    owned === 'true' && ownedTotal === 0
      ? []
      : [
          {
            card: summary({ slug: 'scout', name: 'Scout' }),
            legal: true,
            maxCopies: 3,
            illegalReason: null,
            warnings: [],
          },
        ]
  return { items, total: items.length, page: 1, pageSize: 30 }
})
registerEndpoint('/api/v1/card-facets', () => ({ traits: [], keywords: [] }))
registerEndpoint('/api/v1/cycles', () => ({ items: [] }))
registerEndpoint('/api/v1/formats', () => ({ items: [] }))

async function settle() {
  await flushPromises()
  await new Promise((r) => setTimeout(r, 30))
  await flushPromises()
}

async function mountBrowser() {
  const wrapper = await mountSuspended(withApp(CardBrowser))
  await settle()
  return wrapper
}

beforeEach(() => {
  localStorage.clear()
  const builder = useDeckBuilder()
  builder.discard()
  builder.start(warlordCard(), [squadCard()])
  useCookie('builder-owned-only').value = null
  ownedQueries = []
  ownedTotal = 1
})
afterEach(() => {
  useUser().setUser(null)
})

describe('deck builder: owned cards only', () => {
  it('is not offered when signed out', async () => {
    const wrapper = await mountBrowser()
    expect(wrapper.find('[data-testid="owned-only"]').exists()).toBe(false)
    expect(ownedQueries.every((q) => q === undefined)).toBe(true)
  })

  it('limits the card list to owned cards when switched on, and remembers it', async () => {
    useUser().setUser(USER)
    const wrapper = await mountBrowser()
    const toggle = wrapper.get('button[data-testid="owned-only"]')
    expect(toggle.attributes('aria-checked')).toBe('false')
    expect(ownedQueries.at(-1)).toBeUndefined()

    await toggle.trigger('click')
    await settle()
    expect(ownedQueries.at(-1)).toBe('true')
    expect(useCookie('builder-owned-only').value).toBe(true)

    // A fresh builder starts with the switch on (cleared cache, so it asks the API again).
    wrapper.unmount()
    clearNuxtData()
    ownedQueries = []
    const again = await mountBrowser()
    expect(again.get('button[data-testid="owned-only"]').attributes('aria-checked')).toBe('true')
    expect(ownedQueries.at(-1)).toBe('true')

    await again.get('button[data-testid="owned-only"]').trigger('click')
    await settle()
    expect(ownedQueries.at(-1)).toBeUndefined()
    expect(useCookie('builder-owned-only').value).toBe(false)
  })

  it('points to the collection page when no owned card matches', async () => {
    useUser().setUser(USER)
    ownedTotal = 0
    const wrapper = await mountBrowser()
    await wrapper.get('button[data-testid="owned-only"]').trigger('click')
    await settle()
    const empty = wrapper.get('[data-testid="owned-empty"]')
    expect(empty.text()).toContain('No card you own matches')
    expect(empty.get('a').attributes('href')).toBe('/collection')
  })
})
