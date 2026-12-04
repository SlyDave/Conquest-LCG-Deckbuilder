import { describe, expect, it } from 'vitest'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { h } from 'vue'
import DefaultLayout from '~/layouts/default.vue'

registerEndpoint('/api/v1/auth/me', () => null)

describe('default layout', () => {
  it('renders the header, main content and footer disclaimer', async () => {
    const wrapper = await mountSuspended(DefaultLayout, {
      slots: { default: () => h('p', 'Page body') },
    })
    expect(wrapper.find('header').exists()).toBe(true)
    expect(wrapper.get('main#main').text()).toContain('Page body')
    expect(wrapper.text()).toContain('not produced, endorsed or supported by')
    expect(wrapper.text()).toContain('trademarks of Games Workshop Ltd')
  })

  it('opens and closes the mobile menu', async () => {
    const wrapper = await mountSuspended(DefaultLayout)
    const toggle = wrapper.get('[data-testid="mobile-menu-toggle"]')
    const menu = wrapper.get('[data-testid="mobile-menu"]')

    expect(toggle.attributes('aria-expanded')).toBe('false')
    expect(toggle.attributes('aria-controls')).toBe(menu.attributes('id'))
    const hidden = () => (menu.attributes('style') ?? '').includes('display: none')
    expect(hidden()).toBe(true)

    await toggle.trigger('click')
    expect(toggle.attributes('aria-expanded')).toBe('true')
    expect(toggle.attributes('aria-label')).toBe('Close menu')
    expect(hidden()).toBe(false)
    const links = menu.findAll('a').map((a) => a.text())
    expect(links).toEqual(
      expect.arrayContaining([
        'Cards',
        'Decks',
        'Deck builder',
        'Formats & ban lists',
        'Rules FAQ',
      ]),
    )

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await wrapper.vm.$nextTick()
    expect(toggle.attributes('aria-expanded')).toBe('false')
    expect(toggle.attributes('aria-label')).toBe('Open menu')
  })
})
