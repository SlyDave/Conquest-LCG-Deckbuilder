import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import IndexPage from '~/pages/index.vue'
import { FACTIONS, FACTION_SLUGS } from '~/utils/factions'

describe('home page', () => {
  it('renders the hero and the placeholder sections', async () => {
    const wrapper = await mountSuspended(IndexPage)
    expect(wrapper.get('h1').text()).toBe('Conquest Deckbuilder')
    expect(wrapper.text()).toContain('Latest published decks')
    expect(wrapper.text()).toContain('Browse by faction')
  })

  it('links a tile for every faction', async () => {
    const wrapper = await mountSuspended(IndexPage)
    for (const slug of FACTION_SLUGS) {
      const link = wrapper.find(`a[href="/cards?faction=${slug}"]`)
      expect(link.exists(), slug).toBe(true)
      expect(link.text()).toContain(FACTIONS[slug].name)
    }
  })
})
