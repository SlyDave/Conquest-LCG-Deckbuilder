import { describe, expect, it } from 'vitest'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import PackPage from '~/pages/packs/[slug].vue'
import { summary } from './fixtures'
import { withApp } from './with-app'

registerEndpoint('/api/v1/packs/the-scourge', () => ({
  slug: 'the-scourge',
  name: 'The Scourge',
  kind: 'war-pack',
  releaseOrder: 3,
  official: true,
  cycle: { slug: 'warlord-cycle', name: 'Warlord Cycle', official: true, source: null },
  cardCount: 3,
  copyCount: 7,
  planetCount: 0,
  cards: [
    {
      quantity: 3,
      card: summary({ slug: 'ork-event', name: 'Ork Event', faction: 'orks', type: 'event' }),
    },
    {
      quantity: 3,
      card: summary({ slug: 'eldar-army', name: 'Eldar Army', faction: 'eldar', type: 'army' }),
    },
    {
      quantity: 1,
      card: summary({ slug: 'ork-army', name: 'Ork Army', faction: 'orks', type: 'army' }),
    },
  ],
  planets: [],
  siblings: [{ slug: 'the-scourge', name: 'The Scourge', kind: 'war-pack' }],
}))

describe('pack page', () => {
  it('groups the cards by card type by default', async () => {
    const wrapper = await mountSuspended(withApp(PackPage), { route: '/packs/the-scourge' })
    const groups = wrapper.findAll('[data-group]').map((g) => g.attributes('data-group'))
    expect(groups).toEqual(['army', 'event'])
  })
})
