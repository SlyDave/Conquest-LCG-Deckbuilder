import { describe, expect, it } from 'vitest'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import CardPage from '~/pages/cards/[slug].vue'
import { catoDetail } from './fixtures'
import { withApp } from './with-app'

const banned = () => ({
  ...catoDetail(),
  slug: 'banned-cato',
  banned: true,
  bans: [
    {
      format: { slug: 'apoka', name: 'Apoka' },
      category: 'First Dawn',
      explanation: 'Banned by the Apoka Cycle card First Dawn.',
      reason: 'Too strong in every deck.',
    },
  ],
})
registerEndpoint('/api/v1/cards/banned-cato', banned)
registerEndpoint('/api/v1/cards/captain-cato-sicarius', () => catoDetail())
registerEndpoint('/api/v1/formats', () => ({
  items: [{ slug: 'apoka', name: 'Apoka', description: null, bannedCount: 15 }],
}))

describe('card page ban explanation', () => {
  it('explains why a banned card is banned, under the card text', async () => {
    const wrapper = await mountSuspended(withApp(CardPage), { route: '/cards/banned-cato' })
    const section = wrapper.get('[data-testid="ban-reason"]')
    expect(section.text()).toContain("Why it's banned")
    expect(section.text()).toContain('Banned in Apoka by First Dawn.')
    expect(section.text()).toContain('Too strong in every deck.')
    expect(section.text()).toContain('Banned by the Apoka Cycle card First Dawn.')
    expect(section.find('a[href="/formats/apoka"]').exists()).toBe(true)
    // Directly after the card text.
    const html = wrapper.html()
    expect(html.indexOf('data-testid="card-text"')).toBeLessThan(
      html.indexOf('data-testid="ban-reason"'),
    )
  })

  it('shows nothing for a legal card', async () => {
    const wrapper = await mountSuspended(withApp(CardPage), {
      route: '/cards/captain-cato-sicarius',
    })
    expect(wrapper.find('[data-testid="ban-reason"]').exists()).toBe(false)
  })
})
