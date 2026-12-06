import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import AboutPage from '~/pages/about.vue'
import { MAIN_NAV } from '~/utils/navigation'

describe('about page', () => {
  it('explains the site and links its main sections', async () => {
    const wrapper = await mountSuspended(AboutPage)
    expect(wrapper.get('h1').text()).toBe('About Conquest Deckbuilder')
    const features = wrapper.get('[data-testid="about-features"]')
    for (const to of ['/cards', '/builder', '/decks', '/collection', '/formats', '/print']) {
      expect(features.find(`a[href="${to}"]`).exists(), to).toBe(true)
    }
    expect(wrapper.find('a[href="/api/docs"]').exists()).toBe(true)
    expect(
      wrapper.find('a[href="https://github.com/SlyDave/warhammer-conquest-manager"]').exists(),
    ).toBe(true)
    expect(wrapper.text()).toContain('unofficial fan site')
  })

  it('is the page the navigation links to', () => {
    const links = MAIN_NAV.flatMap((item) => [item, ...(item.children ?? [])]).map((i) => i.to)
    expect(links).toContain('/about')
  })
})
