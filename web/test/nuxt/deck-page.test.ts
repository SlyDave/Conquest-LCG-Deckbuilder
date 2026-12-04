import { describe, expect, it } from 'vitest'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import DeckPage from '~/pages/decks/[key]/index.vue'
import DecksPage from '~/pages/decks/index.vue'
import { sampleDeck } from './deck-fixtures'

registerEndpoint('/api/v1/decks/abcDEF123456', () => ({ deck: sampleDeck() }))
registerEndpoint('/api/v1/decks/abcDEF123456/comments', () => ({
  items: [
    {
      id: '01a22c00-0000-7000-8000-000000000001',
      target: { kind: 'deck', key: 'abcDEF123456', name: 'Ultramar Vanguard' },
      author: { username: 'grak', displayName: null, avatar: null },
      body: 'Nice **list**',
      createdAt: '2026-11-30T12:00:00.000Z',
      editedAt: null,
      deleted: false,
    },
    {
      id: '01a22c00-0000-7000-8000-000000000002',
      target: { kind: 'deck', key: 'abcDEF123456', name: 'Ultramar Vanguard' },
      author: null,
      body: null,
      createdAt: '2026-11-30T12:05:00.000Z',
      editedAt: null,
      deleted: true,
    },
  ],
  page: 1,
  pageSize: 20,
  total: 2,
}))
registerEndpoint('/api/v1/decks/abcDEF123456/stats', () => ({
  cardCount: 50,
  byType: { army: 30 },
  costCurve: [{ cost: 1, count: 3 }],
  averageCost: 1,
  byFaction: { 'space-marines': 50 },
  commandIcons: 10,
  shields: 5,
  shieldCards: 4,
}))
registerEndpoint('/api/v1/decks', () => ({
  items: [
    {
      key: 'abcDEF123456',
      name: 'Ultramar Vanguard',
      owner: { username: 'vex', displayName: 'Inquisitor Vex' },
      visibility: 'published',
      format: 'apoka',
      warlord: {
        slug: 'captain-cato-sicarius',
        name: 'Captain Cato Sicarius',
        faction: 'space-marines',
      },
      allyFaction: 'astra-militarum',
      tags: ['competitive'],
      likeCount: 3,
      publishedAt: '2026-11-30T12:00:00.000Z',
      updatedAt: '2026-11-30T12:00:00.000Z',
    },
  ],
  page: 1,
  pageSize: 20,
  total: 1,
}))
registerEndpoint('/api/v1/cards', () => ({ items: [], page: 1, pageSize: 100, total: 0 }))

describe('deck page', () => {
  it('renders the deck, its sections, a validity seal and safe description', async () => {
    const wrapper = await mountSuspended(DeckPage, { route: '/decks/abcDEF123456' })
    expect(wrapper.get('[data-testid="deck-name"]').text()).toBe('Ultramar Vanguard')
    expect(wrapper.get('[data-testid="valid-seal"]').text()).toContain('Valid deck')
    expect(wrapper.text()).toContain('Inquisitor Vex')
    expect(wrapper.text()).toContain('Competitive')

    const list = wrapper.get('[data-testid="deck-card-list"]')
    const sections = list.findAll('section').map((s) => s.attributes('data-section'))
    expect(sections).toEqual(['signature', 'pledge', 'army', 'event'])
    expect(list.text()).toContain('3×')
    expect(list.text()).toContain('10th Company Scout')

    const description = wrapper.get('[data-testid="deck-description"]')
    expect(description.find('strong').text()).toBe('Soldiers')
    expect(description.find('script').exists()).toBe(false)
    expect(description.html()).not.toContain('javascript:')
    expect(wrapper.find('[data-testid="owner-actions"]').exists()).toBe(false)
    expect(wrapper.get('[data-testid="like-button"]').text()).toContain('3')

    await flushPromises()
    const thread = wrapper.get('[data-testid="comment-thread"]')
    expect(thread.text()).toContain('Nice list')
    expect(thread.find('[data-testid="comment-deleted"]').text()).toContain(
      'This comment was deleted.',
    )
  })

  it('lists published decks from the search endpoint', async () => {
    const wrapper = await mountSuspended(DecksPage, { route: '/decks' })
    const list = wrapper.get('[data-testid="deck-list"]')
    expect(list.find('a[href="/decks/abcDEF123456"]').text()).toBe('Ultramar Vanguard')
    expect(list.text()).toContain('Captain Cato Sicarius')
    expect(list.text()).toContain('Inquisitor Vex')
  })
})
